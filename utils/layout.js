/**
 * Split a text into pages that fit a box.
 *
 * `measure` is a function that takes a piece of text and returns its height in
 * pixels, for example a getTextLayout call on the watch. The function keeps
 * whole words and returns one string per page. It has no imports, so the test
 * in Node can call it with a simple measure function.
 */
export function paginate(text, measure, boxH) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const pages = []
  let index = 0
  while (index < words.length) {
    // Find the largest number of words that still fits. Always take one word,
    // so a word that is too tall on its own cannot loop forever.
    let low = index + 1
    let high = words.length
    let best = index + 1
    while (low <= high) {
      const mid = (low + high) >> 1
      const height = measure(words.slice(index, mid).join(' '))
      if (height <= boxH) {
        best = mid
        low = mid + 1
      } else {
        high = mid - 1
      }
    }
    pages.push(words.slice(index, best).join(' '))
    index = best
  }
  return pages
}

/**
 * Put labelled text sections into pages that fit a box. `heightOf(text)` gives
 * the height of a text block in pixels, and `lineHeight` is one line. Whole
 * words are kept. Used by the NWS text, warnings and data pages.
 */
export function paginateSections(sections, boxH, heightOf, lineHeight) {
  const pages = []
  let page = { blocks: [], used: 0 }
  const startPage = () => {
    if (page.blocks.length) pages.push(page)
    page = { blocks: [], used: 0 }
  }
  const line = Math.max(1, lineHeight)
  for (const section of sections) {
    const label = String(section.label || '')
    const labelH = label ? Math.max(line, heightOf(label)) : 0
    const restText = String(section.text || '')
    if (labelH && restText && page.used + labelH + line > boxH) startPage()
    if (label) {
      page.blocks.push({ type: 'label', text: label, y: page.used, height: labelH })
      page.used += labelH
    }
    let rest = restText
    while (rest) {
      const remaining = boxH - page.used
      if (remaining < line) {
        startPage()
        continue
      }
      const chunks = paginate(rest, (text) => heightOf(text), remaining)
      const chunk = chunks[0]
      const height = Math.max(line, heightOf(chunk))
      page.blocks.push({ type: 'text', text: chunk, y: page.used, height })
      page.used += height
      rest = chunks.slice(1).join(' ')
      if (rest) startPage()
    }
  }
  if (page.blocks.length) pages.push(page)
  return pages.length ? pages : [{ blocks: [] }]
}
