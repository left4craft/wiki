import React, { createElement, useEffect, useRef, useState } from 'react'
import { ButtonLink, Callout, Command, DataTable, Disclosure, GameModeCard, Steps } from '@left4craft/ui'
import { BookOpen, Check, Copy } from 'lucide-react'

function InlineCommand({ value }) {
  const ref = useRef(null)
  const [status, setStatus] = useState('Copy')
  useEffect(() => {
    if (status === 'Copy') return
    const timer = setTimeout(() => setStatus('Copy'), 2500)
    return () => clearTimeout(timer)
  }, [status])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Copied')
    } catch {
      window.getSelection()?.selectAllChildren(ref.current)
      setStatus('Selected')
    }
  }
  const Icon = status === 'Copied' ? Check : Copy
  return (
    <>
      <code ref={ref}>{value}</code>
      <button
        type="button"
        className="copy"
        onClick={copy}
        title={status + ' ' + value}
        aria-live="polite"
        aria-label={status + ' ' + value}
      >
        <Icon size={15} aria-hidden />
        {status !== 'Copy' && status}
      </button>
    </>
  )
}

const tones = {
  note: 'info',
  tip: 'hint',
  hint: 'hint',
  question: 'question',
  warning: 'warning',
  danger: 'error',
  error: 'error',
  success: 'success',
  quote: 'quote',
}

function render(node, key, page, context) {
  if (typeof node === 'string') return node
  const { tag, props, items } = node
  const classes = props.className?.split(' ') || []
  const children = (nodes = items, parent = tag) => nodes.map((child, i) => render(child, i, page, parent))

  if (tag === 'img') return <img key={key} {...props} draggable={false} />
  if (tag === 'h1') {
    return (
      <div className="l4c-title" key={key}>
        <span>
          <BookOpen size={16} aria-hidden />
          {page.path.startsWith('/staff-guide/') ? 'Staff guide' : 'Player guide'}
        </span>
        <h1 {...props}>{children()}</h1>
      </div>
    )
  }
  if (tag === 'game-modes') {
    return (
      <div key={key} className="modes">
        {page.modes.map((mode) => (
          <GameModeCard key={mode.id} mode={mode.id} name={mode.name} href={mode.url} draggable={false}>
            {mode.description}
          </GameModeCard>
        ))}
      </div>
    )
  }
  if (classes.includes('admonition')) {
    const title = items.find((item) => item.props?.className === 'admonition-title')
    return (
      <Callout key={key} tone={tones[classes[1]] || 'info'} title={title && children(title.items)}>
        {children(items.filter((item) => item !== title))}
      </Callout>
    )
  }
  if (tag === 'details') {
    const summary = items.find((item) => item.tag === 'summary')
    if (summary)
      return (
        <Disclosure
          key={key}
          {...props}
          className={'l4c-disclosure ' + (props.className || '')}
          summary={children(summary.items)}
        >
          {children(items.filter((item) => item !== summary))}
        </Disclosure>
      )
  }
  if (tag === 'a' && classes.includes('md-button')) {
    return (
      <ButtonLink
        key={key}
        {...props}
        variant={classes.includes('md-button--primary') ? 'primary' : 'secondary'}
      >
        {children()}
      </ButtonLink>
    )
  }
  if (
    tag === 'ol' &&
    context === 'root' &&
    !Object.keys(props).length &&
    !items.some((item) => item.props?.id)
  ) {
    return (
      <Steps
        key={key}
        items={items.filter((item) => item.tag === 'li').map((item) => children(item.items, 'li'))}
      />
    )
  }
  if (tag === 'table' && !items.some((item) => item.tag === 'caption')) {
    return (
      <DataTable key={key} caption={node.caption || page.title} {...props}>
        {children()}
      </DataTable>
    )
  }
  if (tag === 'th')
    return (
      <th key={key} scope="col" {...props}>
        {children()}
      </th>
    )
  const usage = tag === 'p' && items[0]?.trim?.() === 'Usage:' && items[1]?.tag === 'code'
  const alias = items.length === 4 && items[2]?.trim?.() === 'or' && items[3]?.tag === 'code'
  if (usage && (items.length === 2 || alias)) {
    return (
      <Command key={key} value={items[1].items[0]}>
        {alias && <>Alias {children(items.slice(3))}</>}
      </Command>
    )
  }
  if (
    tag === 'code' &&
    items.length === 1 &&
    items[0]?.startsWith?.('/') &&
    ['li', 'p', 'command'].includes(context)
  ) {
    return <InlineCommand key={key} value={items[0]} />
  }
  if (tag === 'td' && key === 0 && items.length === 1) {
    return (
      <td key={key} {...props}>
        {items[0]?.startsWith?.('/') ? <InlineCommand value={items[0]} /> : children(items, 'command')}
      </td>
    )
  }
  return createElement(tag, { ...props, key }, ...children())
}

export function Content({ nodes, page }) {
  return nodes.map((node, i) => render(node, i, page, 'root'))
}
