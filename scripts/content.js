import { fromHtml } from 'hast-util-from-html'
import { toJsxRuntime } from 'hast-util-to-jsx-runtime'

// Normalize class names, inline styles, SVG attributes and table whitespace at
// build time. The resulting data can be rendered by React on either side.
function element(tag, { children, ...props }) {
  const items = children == null ? [] : [children].flat()
  return { tag, props, items }
}

export function compile(html, headings = []) {
  const tree = fromHtml(html, { fragment: true })
  for (const child of tree.children) {
    if (child.type === 'comment' && child.value.trim() === 'game modes') {
      Object.assign(child, { type: 'element', tagName: 'game-modes', properties: {}, children: [] })
    }
  }
  const { items } = toJsxRuntime(tree, { Fragment: 'root', jsx: element, jsxs: element })
  let caption
  for (const node of items) {
    if (/^h[2-6]$/.test(node.tag)) caption = headings.find((h) => h.href === '#' + node.props.id)?.label
    if (node.tag === 'table') node.caption = caption
  }
  return items
}
