// Text that the pages make from the forecast numbers.
// No imports on purpose, so tools/test.mjs can load it in Node.

/**
 * One line about rain in the next 60 minutes. `steps` holds the rain in mm for
 * each of the next four 15-minute slots. A slot under 0.1 mm counts as dry.
 * Returns '' when there is no nowcast data.
 */
export function nowcastText(steps, t) {
  if (!Array.isArray(steps) || !steps.length) return ''
  const wet = 0.1
  let start = -1
  for (let i = 0; i < steps.length; i += 1) {
    if (Number(steps[i]) >= wet) {
      start = i
      break
    }
  }
  if (start < 0) return t('rainNone')
  if (start === 0) {
    let end = steps.length
    for (let i = 0; i < steps.length; i += 1) {
      if (Number(steps[i]) < wet) {
        end = i
        break
      }
    }
    if (end >= steps.length) return t('rainNowAll')
    return t('rainNowStops', { n: end * 15 })
  }
  return t('rainIn', { n: start * 15 })
}

/** Age line for a forecast older than the fresh window, or '' when it is fresh. */
export function ageText(savedAt, now, freshMs, t) {
  if (!savedAt) return ''
  const age = Number(now) - Number(savedAt)
  if (!isFinite(age) || age <= freshMs) return ''
  const minutes = Math.round(age / 60000)
  if (minutes < 60) return t('ageMin', { n: Math.max(1, minutes) })
  return t('ageHour', { n: Math.max(1, Math.round(minutes / 60)) })
}

/** Alert event names of the new forecast that the old forecast did not have. */
export function newAlertEvents(previous, next) {
  const before = (previous && Array.isArray(previous.alerts) && previous.alerts) || []
  const after = (next && Array.isArray(next.alerts) && next.alerts) || []
  const known = before.map((alert) => String(alert && alert.event ? alert.event : ''))
  return after
    .map((alert) => String(alert && alert.event ? alert.event : ''))
    .filter((event) => event && known.indexOf(event) < 0)
}

/** Saved places: no more than MAX_PLACES, and no place with the same position twice. */
export const MAX_PLACES = 5

/** Why a place cannot be added: 'invalid', 'duplicate', 'full', or '' when it can. */
export function placeAddStatus(places, place) {
  const list = Array.isArray(places) ? places.slice(0, MAX_PLACES) : []
  const lat = Number(place && place.lat)
  const lon = Number(place && place.lon)
  if (!isFinite(lat) || !isFinite(lon)) return 'invalid'
  const exists = list.some((item) => Math.abs(item.lat - lat) < 0.001 && Math.abs(item.lon - lon) < 0.001)
  if (exists) return 'duplicate'
  if (list.length >= MAX_PLACES) return 'full'
  return ''
}

export function addPlace(places, place) {
  const list = Array.isArray(places) ? places.slice(0, MAX_PLACES) : []
  if (placeAddStatus(places, place)) return list
  list.push({ lat: Number(place.lat), lon: Number(place.lon), label: String((place && place.label) || '') })
  return list
}

/** True when an old forecast needs a new request while the page stays open. */
export function needsAutoRefresh(forecast, now, freshMs, lastTryAt, retryMs) {
  if (!forecast) return false
  const savedAt = Number(forecast.savedAt) || 0
  const age = Number(now) - savedAt
  if (!isFinite(age) || age <= freshMs) return false
  const last = Number(lastTryAt) || 0
  if (last > 0 && Number(now) - last < retryMs) return false
  return true
}

/** The hour with the highest rain chance in the next list, or null. */
export function nextRainChance(hours) {
  if (!Array.isArray(hours)) return null
  let best = null
  for (const hour of hours) {
    const pop = Number(hour && hour.pop)
    if (!isFinite(pop) || pop <= 0) continue
    if (!best || pop > best.chance) best = { chance: Math.round(pop), time: String((hour && hour.time) || '') }
  }
  return best
}
