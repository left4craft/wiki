"""Run after mkdocs build --strict. Only uses the standard library."""

import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

SITE = Path(__file__).resolve().parents[1] / "site"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.descriptions = []
        self.canonicals = []
        self.classes = set()
        self.titles = 0
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        self.classes.update(attrs.get("class", "").split())
        if tag == "h1":
            self.titles += 1
        if tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs["content"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs["href"])
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])


class ThemeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {
            "/" + path.parent.relative_to(SITE).as_posix().strip("."): Page(path)
            for path in SITE.rglob("index.html")
        }

    def test_status_probe_homepage_title(self):
        # Left4Status checks the first title in the first 64 KiB without running JS.
        with (SITE / "index.html").open("rb") as home:
            head = home.read(64 * 1024)
        title = re.search(rb"<title\b[^>]*>([^<]*)</title>", head, re.I)
        self.assertIsNotNone(title)
        self.assertEqual(title[1], b"Left4Craft Wiki")

    def test_article_layout(self):
        self.assertIn("/", self.pages)
        for path, page in self.pages.items():
            with self.subTest(path=path):
                self.assertEqual(page.titles, 1)
                self.assertLessEqual(
                    {"l4c-theme", "l4c-article", "l4c-guides", "git-revision-date-localized-plugin"},
                    page.classes,
                )
                self.assertTrue(any("/edit/master/docs/" in url for url in page.links))
        self.assertIn("l4c-mode", self.pages["/"].classes)
        self.assertIn("l4c-callout", self.pages["/gamemodes/survival"].classes)
        self.assertIn("l4c-disclosure", self.pages["/welcome"].classes)
        self.assertIn("l4c-table", self.pages["/old-worlds"].classes)
        self.assertIn("l4c-steps", self.pages["/old-worlds"].classes)
        self.assertIn("l4c-command", self.pages["/staff-guide/core"].classes)

    def test_search_metadata(self):
        seen = set()
        for path, page in self.pages.items():
            with self.subTest(path=path):
                canonical = "https://wiki.left4craft.org" + path.rstrip("/") + "/"
                self.assertEqual(page.canonicals, [canonical])
                self.assertEqual(len(page.descriptions), 1)
                description = page.descriptions[0].strip()
                self.assertTrue(description)
                self.assertNotIn(description, seen)
                seen.add(description)

    def test_internal_links_and_assets(self):
        for path, page in self.pages.items():
            for link in page.links:
                url = urlsplit(urljoin(path.rstrip("/") + "/", link))
                if url.scheme or url.netloc:
                    continue
                target = unquote(url.path).rstrip("/") or "/"
                if target in self.pages:
                    self.assertTrue(url.path.endswith("/"), (path, link))
                    if url.fragment:
                        self.assertIn(unquote(url.fragment), self.pages[target].ids, (path, link))
                else:
                    self.assertTrue((SITE / target.lstrip("/")).is_file(), (path, link))

    def test_full_text_search(self):
        docs = json.loads((SITE / "search/search_index.json").read_text())["docs"]
        entries = {doc["location"]: doc["text"] for doc in docs}
        self.assertIn("/whisper", entries["essentials/#left4chat-commands"])
        self.assertEqual({"/" + key.rstrip("/") for key in entries if "#" not in key}, self.pages.keys())
        for location in entries:
            path, _, anchor = location.partition("#")
            if anchor:
                self.assertIn(anchor, self.pages["/" + path.rstrip("/")].ids)
