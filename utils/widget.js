// Widget layout and text helpers. No imports on purpose, so tools/test.mjs
// can load this file in Node.

const ROUND_SCREEN = {
  x: 0.13,
  w: 0.74,
  place: [0.07, 0.07, 0.046],
  temp: [0.135, 0.18, 0.165],
  cond: [0.315, 0.075, 0.055],
  hilo: [0.385, 0.06, 0.048],
  rain: [0.45, 0.06, 0.045],
  hours: [0.51, 0.06, 0.04],
  next: [0.57, 0.06, 0.04],
  source: [0.64, 0.055, 0.036],
}

const SQUARE_SCREEN = {
  x: 0.09,
  w: 0.82,
  place: [0.05, 0.065, 0.05],
  temp: [0.11, 0.18, 0.17],
  cond: [0.285, 0.075, 0.06],
  hilo: [0.355, 0.06, 0.052],
  rain: [0.42, 0.06, 0.048],
  hours: [0.48, 0.06, 0.043],
  next: [0.54, 0.06, 0.043],
  source: [0.61, 0.055, 0.038],
}

/**
 * Layout of the home-screen widget for a round or a square screen.
 * `contentHeight` is the card height for a shortcut card; the default is the
 * full screen height. The screen height still selects the round or square rows.
 */
export function widgetLayout(width, height, contentHeight) {
  const round = width === height
  const spec = round ? ROUND_SCREEN : SQUARE_SCREEN
  const cardHeight = Number(contentHeight) > 0 ? Number(contentHeight) : height
  // On a shortcut card the rows fill the whole card instead of keeping the
  // empty lower band of the full-screen home widget.
  const card = cardHeight < height
  const bottom = spec.source[0] + spec.source[1]
  const rowsHeight = card ? cardHeight / bottom : height
  const scale = rowsHeight / height
  const box = { x: Math.round(width * spec.x), w: Math.round(width * spec.w) }
  const rows = {}
  for (const key of ['place', 'temp', 'cond', 'hilo', 'rain', 'hours', 'next', 'source']) {
    const [y, h, size] = spec[key]
    rows[key] = {
      y: Math.round(rowsHeight * y),
      h: Math.round(rowsHeight * h),
      size: Math.max(9, Math.round(width * size * scale)),
    }
  }
  return { round, box, rows }
}

/** Next few hours as one line, for example "15:00 9°C 40% · 16:00 10°C 20%". */
export function upcomingHours(hours, tempOf, unit, maxItems) {
  if (!Array.isArray(hours) || !hours.length) return ''
  const limit = Number(maxItems) > 0 ? Number(maxItems) : 3
  const parts = []
  for (const hour of hours) {
    if (parts.length >= limit) break
    if (!hour || !hour.time) continue
    const temp = tempOf(hour.temp)
    if (temp === null || temp === undefined) continue
    const pop = Number(hour.pop)
    const rain = isFinite(pop) && hour.pop !== null && hour.pop !== undefined ? ` ${Math.round(pop)}%` : ''
    parts.push(`${hour.time} ${temp}°${unit || ''}${rain}`)
  }
  return parts.join(' · ')
}

/** Page that opens when the user taps the widget. */
export function widgetTapUrl(setting) {
  if (setting === 'days') return 'page/days'
  if (setting === 'hours') return 'page/hours'
  if (setting === 'alerts') return 'page/alerts'
  return 'page/index'
}
