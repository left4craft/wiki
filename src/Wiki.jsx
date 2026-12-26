import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ScrollRestoration, useLoaderData, useLocation, useNavigate, useNavigation } from 'react-router'
import {
  Article,
  Breadcrumbs,
  ButtonLink,
  PageTitle,
  SiteFooter,
  SiteHeader,
  ThemeToggle,
} from '@left4craft/ui'
import { ArrowRight } from 'lucide-react'
import { Content } from './Content.jsx'
import { Guides, PageContents } from './Navigation.jsx'

const portal = 'https://www.left4craft.com'
const headerLinks = [
  { href: portal + '/#survival', label: 'Game modes' },
  { href: portal + '/vote', label: 'Vote' },
  { href: portal + '/shop', label: 'Shop' },
  { href: '/', label: 'Wiki' },
  { href: 'https://l4c.link/discord', label: 'Discord' },
]

function Header() {
  return (
    <SiteHeader
      href={portal + '/'}
      brand={
        <>
          <img src="/img/brand.png" width="39" height="39" alt="" draggable={false} />
          Left4Craft
        </>
      }
      links={headerLinks}
      active="/"
      actions={
        <ButtonLink href={portal + '/join'} variant="primary" size="small">
          Play now
          <ArrowRight size={17} strokeWidth={2.5} aria-hidden />
        </ButtonLink>
      }
    />
  )
}

function Footer({ site }) {
  const [theme, setTheme] = useState('dark')
  useEffect(() => setTheme(document.documentElement.dataset.theme || 'dark'), [])
  function changeTheme(value) {
    document.documentElement.dataset.theme = value
    setTheme(value)
    try {
      localStorage.setItem('l4c-theme', value)
    } catch {}
  }
  const resources = [
    { href: portal + '/join', label: 'How to join' },
    { href: portal + '/#community', label: 'Community' },
    { href: '/rules/', label: 'Rules' },
    { href: portal + '/punishments', label: 'Punishments' },
    { href: 'https://status.left4craft.com/', label: 'Status' },
    { href: site.repo, label: 'GitHub' },
    { href: portal + '/tos', label: 'Terms of service' },
    { href: portal + '/privacy', label: 'Privacy' },
  ]
  return (
    <SiteFooter links={resources}>
      <div className="credits">
        <span>
          © {site.year} <a href="https://github.com/left4craft">Left4Craft</a> ·{' '}
          <a href="/contributing/">Contribute to the wiki</a> ·{' '}
          <a href="mailto:support@left4craft.com">support@left4craft.com</a>
        </span>
        <ThemeToggle theme={theme} onChange={changeTheme} />
      </div>
      <p>NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.</p>
    </SiteFooter>
  )
}

const organization = {
  '@type': 'Organization',
  '@id': portal + '/#organization',
  name: 'Left4Craft',
  url: portal + '/',
  logo: portal + '/images/logo.png',
  sameAs: ['https://github.com/Left4Craft'],
}

function StructuredData({ page }) {
  if (page.path !== '/' && !page.published) return null
  const entity = page.path === '/' ? organization : {
    '@type': 'Article',
    headline: page.headline,
    description: page.description,
    mainEntityOfPage: page.canonical,
    datePublished: page.published,
    dateModified: page.modified || undefined,
    publisher: organization,
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', ...entity }).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}

function ArticlePage({ page, manifest }) {
  if (!page.content)
    return (
      <Article>
        <PageTitle eyebrow="Error 404">Page not found</PageTitle>
        <p>
          Try searching the guides or <a href="/">return to the wiki home page</a>.
        </p>
      </Article>
    )
  const crumbs = [{ label: 'Wiki', href: '/' }]
  for (const [index, label] of page.ancestors.entries()) {
    const href =
      page.path
        .split('/')
        .slice(0, index + 2)
        .join('/') + '/'
    if (href !== page.path && (href === '/gamemodes/' || manifest[href])) {
      crumbs.push({ label, href: href === '/gamemodes/' ? '/#welcome-to-left4crafts-wiki' : href })
    }
  }
  if (page.path !== '/') crumbs.push({ label: page.title, href: page.path })
  return (
    <Article
      updated={
        page.updated && (
          <span>
            Last updated <time dateTime={page.modified}><Content nodes={page.updated} /></time>
          </span>
        )
      }
      editHref={page.editHref}
      previous={page.previous}
      next={page.next}
    >
      <Breadcrumbs links={crumbs} />
      {!page.content.some((node) => node.tag === 'h1') && <PageTitle>{page.title}</PageTitle>}
      <Content nodes={page.content} page={page} />
    </Article>
  )
}

// Links in both Markdown and shared components are standard anchors. Intercept
// only known wiki documents, leaving downloads, other sites and new tabs native.
function wikiLink(event, manifest) {
  const link = event.target.closest('a[href]')
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
  const url = new URL(link.href)
  if (url.origin !== location.origin) return
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  if (manifest[url.pathname]) return url
}

// Browsers can start dragging the enclosing link even on a non-draggable image.
function preventImageDrag(event) {
  if (event.target.matches('img, a:has(img)')) event.preventDefault()
}

function Wiki({ site, prefetch }) {
  const page = useLoaderData()
  const location = useLocation()
  const navigate = useNavigate()
  const navigation = useNavigation()
  const article = useRef(null)
  const previous = useRef(page.path)

  useLayoutEffect(() => {
    clearTimeout(window.wikiStartup)
    document.documentElement.classList.add('js')
    document.title = page.documentTitle
    document.querySelector('meta[name="description"]').content = page.description
    if (page.canonical) {
      document.querySelector('meta[property="og:type"]').content = page.published ? 'article' : 'website'
      document.querySelector('meta[property="og:title"]').content = page.documentTitle
      document.querySelector('meta[property="og:description"]').content = page.description
      document.querySelector('meta[property="og:url"]').content = page.canonical
      document.querySelector('link[rel="canonical"]').href = page.canonical
    }
    if (previous.current !== page.path) {
      previous.current = page.path
      article.current.focus({ preventScroll: true })
    }
  }, [page])

  function follow(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return
    const url = wikiLink(event, site.routes)
    if (!url) return
    event.preventDefault()
    if (url.hash === '#article') article.current.focus({ preventScroll: true })
    const to = url.pathname + url.search + url.hash
    navigate(to, { replace: to === location.pathname + location.search + location.hash })
  }
  function warm(event) {
    const url = wikiLink(event, site.routes)
    if (url) prefetch(url.pathname)
  }

  // Leave the noindex 404 shell via a normal document navigation.
  const handlers = page.canonical && { onClick: follow, onMouseOver: warm, onFocus: warm, onTouchStart: warm }
  return (
    <div className="wiki" onDragStart={preventImageDrag} {...handlers}>
      <a className="skip" href="#article">
        Skip to content
      </a>
      <Header />
      <main aria-busy={navigation.state !== 'idle'}>
        <Guides groups={site.groups} active={page.path} />
        <div id="article" ref={article} tabIndex={-1}>
          <StructuredData page={page} />
          <ArticlePage key={page.path} page={page} manifest={site.routes} />
        </div>
        {page.headings?.length > 0 && <PageContents key={page.path} headings={page.headings} />}
      </main>
      <Footer site={site} />
      <ScrollRestoration />
    </div>
  )
}

export function routes(site, loader, prefetch) {
  return [{ id: 'wiki', path: '*', loader, element: <Wiki site={site} prefetch={prefetch} /> }]
}
