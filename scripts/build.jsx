import React from 'react'
import { createHash } from 'node:crypto'
import { json as readJSON } from 'node:stream/consumers'
import { copyFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { build } from 'esbuild'
import { renderToString } from 'react-dom/server'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { routes } from '../src/Wiki.jsx'
import { compile } from './content.js'

const out = process.argv[2]
const { pages, ...site } = await readJSON(process.stdin)
const { metafile } = await build({
  entryPoints: ['src/client.jsx'],
  outdir: join(out, 'assets'),
  entryNames: '[name]-[hash]',
  bundle: true,
  minify: true,
  jsx: 'automatic',
  target: 'es2022',
  loader: { '.woff': 'file', '.woff2': 'file', '.png': 'file' },
  metafile: true,
})
const files = Object.keys(metafile.outputs).map((file) => '/' + relative(out, file))
const js = files.find((file) => file.endsWith('.js'))
const css = files.find((file) => file.endsWith('.css'))
const fonts = files.filter((file) => /-latin-(wght|400)-normal-.*\.woff2$/.test(file))

for (const name of ['@fontsource-variable/plus-jakarta-sans', '@fontsource/jersey-10', 'lucide-react']) {
  copyFileSync(`node_modules/${name}/LICENSE`, join(out, 'assets', name.split('/').at(-1) + '-LICENSE.txt'))
}

function pageData({ html, updated, titleOverride, ...meta }) {
  // Left4Status identifies the homepage by its title in the initial HTML.
  const headline = titleOverride || meta.title
  const documentTitle = meta.path === '/' ? site.name : headline + ' · ' + site.name
  return {
    ...meta,
    headline,
    documentTitle,
    content: html == null ? null : compile(html, meta.headings),
    updated: updated && compile(updated),
  }
}

// Each HTML entry includes only its own article. Later navigations load the
// same data by content hash, never another HTML shell or a Markdown parser.
site.routes = {}
site.year = new Date().getUTCFullYear()
const documents = new Map()
for (const page of pages) {
  const data = pageData(page)
  documents.set(data.path, data)
  const json = JSON.stringify(data)
  const hash = createHash('sha256').update(json).digest('hex').slice(0, 16)
  const file = `assets/guide-${hash}.json`
  writeFileSync(join(out, file), json)
  site.routes[data.path] = '/' + file
}
documents.set('/404.html', pageData({ path: '/404.html', title: 'Page not found', description: site.name }))

const handler = createStaticHandler(
  routes(site, ({ request }) => documents.get(new URL(request.url).pathname)),
)
const rendered = {}
for (const [path, data] of documents) {
  const context = await handler.query(new Request(new URL(path, 'https://wiki.left4craft.com')))
  if (context.errors) throw Object.values(context.errors)[0]
  const router = createStaticRouter(handler.dataRoutes, context)
  const html = renderToString(<StaticRouterProvider router={router} context={context} hydrate={false} />)
  rendered[path] = { data, html }
}
process.stdout.write(JSON.stringify({ js, css, fonts, site, pages: rendered }))
