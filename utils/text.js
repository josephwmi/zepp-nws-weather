// Fit a condition name into one line: keep at most `max` characters, cut on a
// word, and mark the cut with a dot-dot-dot. A long NWS name can be 38
// characters, for example "Chance Rain Showers Then Mostly Cloudy".
export function shortForecast(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > 5 ? cut.slice(0, space) : cut).trim()}…`
}
