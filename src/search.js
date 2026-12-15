export async function loadIndex() {
  const response = await fetch('/search/search_index.json')
  if (!response.ok) throw new Error(response.status)
  const { docs } = await response.json()
  const titles = new Map()
  return docs.map((doc) => {
    const [path, anchor] = doc.location.split('#')
    const title = doc.title.replaceAll('&amp;', '&')
    if (!anchor) titles.set(path, title)
    const page = titles.get(path)
    const label = page === title ? page : page + ' › ' + title
    return { path, page, anchor, label, text: doc.text.replaceAll(' ¶', ''), href: '/' + doc.location }
  })
}

// Prefer a section over its page-wide entry when the words occur together.
export function matches(docs, words) {
  const best = new Map()
  for (const doc of docs) {
    const title = (doc.label + ' ' + doc.path.replaceAll('-', ' ')).toLowerCase()
    const body = doc.text.toLowerCase()
    if (!words.every((word) => title.includes(word) || body.includes(word))) continue
    const exact = doc.page.toLowerCase() === words.join(' ')
    const score =
      words.filter((word) => title.includes(word)).length * 2 + Number(!!doc.anchor) + (exact ? 3 : 0)
    if (best.has(doc.path) && best.get(doc.path).score >= score) continue
    best.set(doc.path, { ...doc, score })
  }
  return [...best.values()].sort((a, b) => b.score - a.score)
}
