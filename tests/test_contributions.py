"""Exercise the same build with a temporary copy of the docs tree."""

import json
import unittest
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory

from mkdocs.commands.build import build
from mkdocs.config import load_config

ROOT = Path(__file__).resolve().parents[1]


class ContributionTests(unittest.TestCase):
    def test_nested_markdown_becomes_a_route(self):
        with TemporaryDirectory() as work:
            docs = Path(work) / "docs"
            site = Path(work) / "site"
            copytree(ROOT / "docs", docs)
            folder = docs / "more" / "examples"
            folder.mkdir(parents=True)
            (folder / "new-guide.md").write_text(
                '# Test guide\n\n!!! hint "A hint"\n    Example\n\n## More\n\n[Rules](../../rules.md#rules)'
            )
            (folder / "alpha.md").write_text("# Alphabetical")
            (folder / ".pages").write_text("title: Nested guides\narrange: [new-guide.md, alpha.md]\n")
            config = load_config(
                config_file=str(ROOT / "mkdocs.yml"), docs_dir=str(docs), site_dir=str(site), strict=True
            )
            # The temporary copy has no Git history.
            config.plugins["git-revision-date-localized"].config["enabled"] = False
            build(config)

            route = "more/examples/new-guide/"
            article = (site / route / "index.html").read_text()
            self.assertIn('class="l4c-callout"', article)
            self.assertIn('id="more"', article)
            self.assertIn("/edit/master/docs/more/examples/new-guide.md", article)
            home = (site / "index.html").read_text()
            self.assertLess(home.index("Nested guides"), home.index("Test guide"))
            self.assertLess(home.index("Test guide"), home.index("Alphabetical"))
            data = json.loads(home.split('id="wiki-data" type="application/json">')[1].split("</script>")[0])
            asset = data["site"]["routes"]["/" + route]
            self.assertEqual(json.loads((site / asset.lstrip("/")).read_text())["title"], "Test guide")
            index = json.loads((site / "search/search_index.json").read_text())
            self.assertIn(route + "#more", [doc["location"] for doc in index["docs"]])
