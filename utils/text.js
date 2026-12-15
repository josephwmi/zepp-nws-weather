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

// NWS text can hold more than one day, for example "Tonight: ... Wednesday: ...".
// Split it at the day labels so each day can start on a new line.
const DAY_LABEL = /\b(?:Today|Tonight|Tomorrow|This Afternoon|Overnight|(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: Night)?):/g

export function splitDayText(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const matches = []
  DAY_LABEL.lastIndex = 0
  let match = DAY_LABEL.exec(clean)
  while (match) {
    matches.push({ index: match.index, label: match[0] })
    match = DAY_LABEL.exec(clean)
  }
  if (!matches.length) return []
  const sections = []
  if (matches[0].index > 0) {
    const before = clean.slice(0, matches[0].index).trim()
    if (before) sections.push({ label: '', text: before })
  }
  for (let i = 0; i < matches.length; i += 1) {
    const start = matches[i].index + matches[i].label.length
    const end = i + 1 < matches.length ? matches[i + 1].index : clean.length
    sections.push({ label: matches[i].label, text: clean.slice(start, end).trim() })
  }
  return sections
}
