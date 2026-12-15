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
