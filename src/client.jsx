import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { createBrowserRouter, redirectDocument } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { routes } from './Wiki.jsx'
import '@left4craft/ui/styles.css'
import './wiki.css'

const { site, page } = JSON.parse(document.getElementById('wiki-data').textContent)
const cache = new Map([[page.path, Promise.resolve(page)]])

function load(path) {
  if (!cache.has(path)) {
    const pending = fetch(site.routes[path]).then((response) => {
      if (!response.ok) throw new Error(response.status)
      return response.json()
    })
    cache.set(path, pending)
    pending.catch(() => cache.delete(path))
  }
  return cache.get(path)
}

async function loader({ request }) {
  const { pathname } = new URL(request.url)
  if (!site.routes[pathname]) return redirectDocument(request.url)
  try {
    return await load(pathname)
  } catch {
    // A new Pages deployment may have replaced this tab's hashed data files.
    return redirectDocument(request.url)
  }
}

const router = createBrowserRouter(routes(site, loader, load), {
  hydrationData: { loaderData: { wiki: page } },
})
hydrateRoot(document.getElementById('root'), <RouterProvider router={router} />)
