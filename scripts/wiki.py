"""Hand MkDocs' rendered documents to React in a single build step."""

import json
import os
import subprocess
from datetime import date
from functools import cache
from html import unescape
from pathlib import Path

from mkdocs.exceptions import PluginError
from mkdocs.structure.files import InclusionLevel

ROOT = Path(__file__).resolve().parents[1]


def link(item):
    if item:
        return {"label": unescape(item.title), "href": item.abs_url if item.is_page else item.url}


def groups(items, label="Player wiki"):
    links = [link(item) for item in items if not item.is_section]
    if links:
        yield {"label": label, "links": links}
    for item in items:
        if item.is_section:
            yield from groups(item.children, item.title)


def headings(items):
    for item in items:
        if item.level > 1:
            yield {"label": unescape(item.title), "href": item.url, "level": item.level}
        yield from headings(item.children)


def document(page, config, full_history):
    published = page.meta.get("article_published")
    modified = None
    # The date plugin can fall back to build time for untracked files.
    if full_history and page.meta.get("git_revision_date_localized_hash"):
        modified = page.meta["git_revision_date_localized_raw_iso_date"]
    return {
        "path": page.abs_url,
        "title": unescape(page.title),
        "titleOverride": page.meta.get("document_title"),
        "canonical": page.canonical_url,
        "description": page.meta.get("description") or config.site_description,
        "editHref": page.edit_url,
        "published": date.fromisoformat(str(published)).isoformat() if published else None,
        "modified": modified,
        "updated": page.meta.get("git_revision_date_localized") if modified else None,
        "previous": link(page.previous_page),
        "next": link(page.next_page),
        "headings": list(headings(page.toc)),
        "ancestors": [item.title for item in reversed(page.ancestors)],
        "modes": page.meta.get("modes", []),
        "html": page.content,
    }


def on_env(env, *, config, files):
    # Jinja has the final navigation, including .pages ordering. Bundle once per build.
    @cache
    def render_wiki(nav):
        return build(config, files, nav)

    env.globals["render_wiki"] = render_wiki


def build(config, files, nav):
    # MkDocs has already resolved the Markdown hierarchy, dates and anchors here.
    # Leave page.content untouched for its search index and link validation.
    pages = [
        file.page
        for file in files.documentation_pages(inclusion=InclusionLevel.is_in_serve)
        if file.page and file.page.content is not None
    ]
    full_history = subprocess.check_output(
        ["git", "rev-parse", "--is-shallow-repository"], cwd=ROOT, text=True
    ).strip() == "false"
    data = {
        "name": config.site_name,
        "repo": config.repo_url,
        "groups": list(groups(nav)),
        "pages": [document(page, config, full_history) for page in pages],
    }
    try:
        result = subprocess.run(
            ["node", "--import", "tsx", "scripts/build.jsx", config.site_dir],
            cwd=ROOT, env={**os.environ, "NODE_ENV": "production"},
            input=json.dumps(data), stdout=subprocess.PIPE, text=True, check=True,
        )
    except FileNotFoundError as exc:
        raise PluginError("Install Node 24 and run npm ci in the wiki root.") from exc
    except subprocess.CalledProcessError as exc:
        raise PluginError("React build failed. See the Node error above.") from exc
    return json.loads(result.stdout)
