# Left4Craft Wiki

[Read the wiki](https://wiki.left4craft.com) · [Contributing guide](https://wiki.left4craft.com/contributing/)

## How to edit

Use **Edit this page** below an article to open its Markdown file on GitHub. Fork the repository, make your changes and open a pull request. You can also [report a mistake](https://github.com/Left4Craft/wiki/issues).

Add new guides under `docs/`. For example, `docs/gamemodes/survival.md` becomes `/gamemodes/survival/`. Use `index.md` for a folder's landing page. Start with a level-one heading and use relative links such as `[Rules](../rules.md#rules)`. MkDocs discovers pages and builds the navigation and search index automatically. A folder's optional `.pages` file controls ordering and section titles. Adding a page requires no React changes.

Add a unique `description` of 100 to 160 characters in the Markdown file’s YAML front matter. The tests require at least 100. An optional `document_title` sets a more specific browser title while keeping the heading and navigation label short. See [the claims guide](docs/claims.md) for an example.

For a guide, including a short page or a folder’s landing page, set `article_published` to the first publication date in YYYY-MM-DD format. Existing guides use the date the first usable instructions reached `main`, with the source commit in a YAML comment. Leave this field out for the home page, policies and pages without a verified date. It enables Article metadata in static HTML and during navigation. When you add it to a page, also add the page’s path to `guides` in `tests/test_theme.py`. The last updated date comes from the file’s Git revision and is omitted for untracked files or shallow clones.

`docs/007a21589d930d4a6b16b4510a415cfe.txt` is the public [IndexNow](https://www.indexnow.org) key, shared with the main website. Keep the file so search engines accept submissions for this host.

The wiki supports [PyMdown](https://facelessuser.github.io/pymdown-extensions/), including admonitions, expandable details, keyboard shortcuts and emoji. Preserve heading IDs when renaming sections so existing links still work. The home page cards use the `modes` list and `<!-- game modes -->` marker in `docs/index.md`.

## Build locally

Use Python 3.13 and Node 24. From the wiki repository root, run the following commands.

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run dev
```

`npm run dev` runs `mkdocs serve` with live reload. `npm run build` runs `mkdocs build --strict` and writes the complete static site to `site/`. Use `npx wrangler@4 pages dev` to preview that build locally.

## React application

[The MkDocs hook](scripts/wiki.py) passes the rendered Markdown, navigation and Git metadata to [the build script](scripts/build.jsx). It converts HTML into React element data, prerenders every route and bundles the browser app with esbuild. [The HTML template](overrides/main.html) includes the initial article and its data. The site needs no Node server in production.

[The React app](src/Wiki.jsx) uses React Router and the same [Ember Pixel](https://github.com/left4craft/design) header, footer and components as the main website. [The client](src/client.jsx) hydrates the current route, prefetches articles on link hover or focus and caches them for the session. Other domains, downloads and modified clicks use normal browser navigation. Press `/` to search the full MkDocs index.

To upgrade the design system, update the Git revision of `@left4craft/ui` in `package.json`, run `npm install` and commit both npm files. Generated assets stay in `site/`.

## Tests

Run `npm test` for the strict build and static checks. For browser coverage, install Chromium once with `npx playwright install chromium` and run `npm run test:e2e`. These tests cover in-app navigation, history, search, mobile menus and direct links with JavaScript disabled.

## Deploy to Cloudflare Pages

The [left4craft-wiki Pages project](https://left4craft-wiki.pages.dev/) uses Cloudflare's [GitHub integration](https://developers.cloudflare.com/pages/get-started/git-integration/) with `left4craft/wiki`. You can review these settings under **Workers & Pages**.

| Setting | Value |
| --- | --- |
| Project name | `left4craft-wiki` (must match `wrangler.toml`) |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `mkdocs build` |
| Build output directory | `site` |

Keep automatic dependency installation enabled for both `requirements.txt` and `package-lock.json`, including dev dependencies. Use `PYTHON_VERSION=3.13` and `NODE_VERSION=24` for production and preview builds. Pushes to `main` publish the site. Other branches get preview deployments.

The custom domain is `wiki.left4craft.com`. Its [Pages configuration](https://developers.cloudflare.com/pages/configuration/custom-domains/) requires both the domain association in Pages and a `wiki` CNAME pointing to `left4craft-wiki.pages.dev` in the `left4craft.com` zone. To troubleshoot, compare the home page, search, and a nested page like `/gamemodes/survival/` on both hosts over HTTPS.
