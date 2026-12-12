# Left4Craft Wiki

[wiki.left4craft.org](https://wiki.left4craft.org): [Contributing](https://wiki.left4craft.org/contributing)

## How to edit

Anyone with a GitHub can contribute by forking, editing, and making a pull request. *If you spot a small mistake, you can create an [issue](https://github.com/Left4Craft/wiki/issues) to get someone else to fix it.*

There is an edit button at the top (to the right of the title) on every wiki page. Clicking it will take you to the corresponding markdown file.
Pages are stored in `/docs`.
The wiki uses [PyMdown](https://facelessuser.github.io/pymdown-extensions/) ([MkDocs-Material extension](https://squidfunk.github.io/mkdocs-material/extensions/pymdown/)) markdown.

> Collaborators (regular editors) or Left4Craft org/team members have write access and will not need to fork

## Build locally

From the repository root, use Python 3.13 to build the wiki in `site/`.

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
mkdocs build --strict
```

Use `mkdocs serve` for live editing or `npx wrangler@4 pages dev` to test the built site with Cloudflare's local server.

## Deploy to Cloudflare Pages

The [left4craft-wiki Pages project](https://left4craft-wiki.pages.dev/) uses Cloudflare's [GitHub integration](https://developers.cloudflare.com/pages/get-started/git-integration/) with `left4craft/wiki`. You can review these settings under **Workers & Pages**.

| Setting | Value |
| --- | --- |
| Project name | `left4craft-wiki` (must match `wrangler.toml`) |
| Production branch | `master` |
| Framework preset | None |
| Root directory | Repository root |
| Build command | `mkdocs build` |
| Build output directory | `site` |

The [Pages build environment](https://developers.cloudflare.com/pages/framework-guides/deploy-an-mkdocs-site/) installs `requirements.txt` automatically. Both production and preview builds set `PYTHON_VERSION=3.13`. Pushes to `master` publish the site. Other branches get preview deployments.

The custom domain is `wiki.left4craft.org`. Its [Pages configuration](https://developers.cloudflare.com/pages/configuration/custom-domains/) requires both the domain association in Pages and a `wiki` CNAME pointing to `left4craft-wiki.pages.dev` in the `left4craft.org` zone. To troubleshoot, compare the home page, search, and a nested page like `/gamemodes/survival/` on both hosts over HTTPS.
