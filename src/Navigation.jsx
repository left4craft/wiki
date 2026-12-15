import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Contents, SearchField } from '@left4craft/ui'
import { ChevronDown } from 'lucide-react'
import { loadIndex, matches } from './search.js'

function Result({ doc, words }) {
  const text = doc.text.toLowerCase()
  const word = words.find((word) => text.includes(word))
  const position = word ? text.indexOf(word) : 0
  const start = Math.max(0, position - 30)
  const end = position + (word?.length || 0)
  return (
    <a href={doc.href}>
      {doc.label}
      <small>
        {start > 0 && '…'}
        {doc.text.slice(start, position)}
        {word && <mark>{doc.text.slice(position, end)}</mark>}
        {doc.text.slice(end, end + 62)}
        {doc.text.length > end + 62 && '…'}
      </small>
    </a>
  )
}

function Toggle({ id, open, toggle, children }) {
  return (
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => toggle(!open)}>
      {children}
      <ChevronDown size={16} aria-hidden />
    </button>
  )
}

export function Guides({ groups, active }) {
  const location = useLocation()
  const [open, toggle] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(null)
  const [failed, setFailed] = useState(false)
  const links = useRef(null)
  const results = useRef(null)
  const words = query.toLowerCase().trim().split(/\s+/)
  const searching = !!query.trim()
  const found = searching && index ? matches(index, words) : []

  useLayoutEffect(() => {
    toggle(false)
    setQuery(new URLSearchParams(location.search).get('q') || '')
  }, [location])
  useLayoutEffect(() => {
    const group = links.current
    const link = group?.querySelector('[aria-current]')
    if (!link || !group.clientHeight) return
    const top = link.offsetTop
    if (top < group.scrollTop || top + link.offsetHeight > group.scrollTop + group.clientHeight) {
      group.scrollTop = top - group.clientHeight / 2
    }
  }, [active, searching])
  useEffect(() => {
    if (!searching || index) return
    setFailed(false)
    loadIndex()
      .then(setIndex)
      .catch(() => setFailed(true))
  }, [searching, index])
  useEffect(() => {
    function shortcut(event) {
      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.target.tagName !== 'INPUT'
      ) {
        event.preventDefault()
        document.getElementById('search').focus()
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])

  return (
    <nav
      className="l4c-guides"
      aria-label="Guides"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          toggle(false)
          setQuery('')
        }
      }}
    >
      <search>
        <SearchField
          label="Search guides"
          placeholder="Search guides"
          id="search"
          autoComplete="off"
          aria-controls="matches"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') results.current.querySelector('a')?.click()
          }}
        />
        <p role="status">
          {searching &&
            (failed
              ? 'Search unavailable. Browse the guides below.'
              : !index
                ? 'Searching…'
                : found.length
                  ? found.length + (found.length === 1 ? ' guide' : ' guides')
                  : 'No matching guides.')}
        </p>
        <div id="matches" ref={results}>
          {found.map((doc) => (
            <Result key={doc.href} doc={doc} words={words} />
          ))}
        </div>
      </search>
      {(!searching || failed) && (
        <>
          <Toggle id="groups" open={open} toggle={toggle}>
            Guides
          </Toggle>
          <div id="groups" ref={links}>
            {groups.map((group) => (
              <section key={group.label}>
                <strong>{group.label}</strong>
                {group.links.map(({ href, label }) => (
                  <a key={href} href={href} aria-current={active === href ? 'page' : undefined}>
                    {label}
                  </a>
                ))}
              </section>
            ))}
          </div>
        </>
      )}
    </nav>
  )
}

export function PageContents({ headings }) {
  const [open, toggle] = useState(false)
  const [active, setActive] = useState(headings[0].href)
  const { hash } = useLocation()
  useLayoutEffect(() => {
    const items = headings
      .map(({ href }) => ({
        href,
        heading: document.getElementById(href.slice(1)),
      }))
      .filter((item) => item.heading)
    function showSection() {
      const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight
      const target = items.find((item) => item.href === hash)
      const current = items.findLast((item) => item.heading.getBoundingClientRect().top <= 48)
      if (atEnd && target && target.heading.getBoundingClientRect().top >= 0) setActive(hash)
      else if (atEnd && scrollY > 0) setActive(items.at(-1)?.href)
      else setActive((current || items[0])?.href)
    }
    addEventListener('scroll', showSection, { passive: true })
    addEventListener('resize', showSection)
    showSection()
    return () => {
      removeEventListener('scroll', showSection)
      removeEventListener('resize', showSection)
    }
  }, [headings, hash])
  return (
    <div
      className="page-contents"
      onKeyDown={(event) => {
        if (event.key === 'Escape') toggle(false)
      }}
    >
      <Toggle id="headings" open={open} toggle={toggle}>
        On this page
      </Toggle>
      <div id="headings" onClick={() => toggle(false)}>
        <Contents links={headings} active={active} />
      </div>
    </div>
  )
}
