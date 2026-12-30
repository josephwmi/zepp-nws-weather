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

/** Retry wait of the background warning service after a failed try. */
export const SERVICE_RETRY_MS = 5 * 60 * 1000
/** A forecast older than this is clearly marked as stale. */
export const STALE_MS = 6 * 60 * 60 * 1000

/** NWS severity order: Minor is 1 and Extreme is 4. Unknown is 0. */
export function severityRank(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === 'minor') return 1
  if (key === 'moderate') return 2
  if (key === 'severe') return 3
  if (key === 'extreme') return 4
  return 0
}

/** Lowest severity rank for the `minSeverity` setting. */
export function minSeverityRank(setting) {
  if (setting === 'moderate') return 2
  if (setting === 'severe') return 3
  if (setting === 'extreme') return 4
  return 0
}

/** Warnings at or above the `minSeverity` setting. */
export function alertsForLevel(alerts, setting) {
  if (!Array.isArray(alerts)) return []
  const lowest = minSeverityRank(setting)
  if (lowest <= 0) return alerts.slice()
  return alerts.filter((alert) => severityRank(alert && alert.severity) >= lowest)
}

/** New warning events at or above the `minSeverity` setting. */
export function newAlertEventsAtLevel(previous, next, setting) {
  const before = { alerts: alertsForLevel(previous && previous.alerts, setting) }
  const after = { alerts: alertsForLevel(next && next.alerts, setting) }
  return newAlertEvents(before, after)
}

/** True inside quiet hours, for example '22-7' (22:00 to 07:00 local time). */
export function inQuietHours(now, quiet) {
  const text = String(quiet || 'off')
  const parts = text.split('-')
  if (parts.length !== 2) return false
  const start = Number(parts[0])
  const end = Number(parts[1])
  if (!isFinite(start) || !isFinite(end) || start < 0 || start > 23 || end < 0 || end > 24) return false
  if (start === end) return false
  const hour = new Date(Number(now)).getHours()
  if (start > end) return hour >= start || hour < end
  return hour >= start && hour < end
}

/** True when the background service must ask the phone for a new forecast. */
export function serviceDue(now, settings, forecast, lastTryAt) {
  if (!settings || settings.alerts !== true) return false
  const last = Number(lastTryAt) || 0
  if (last > 0 && Number(now) - last < SERVICE_RETRY_MS) return false
  const minutes = Number(settings.refreshMin)
  const freshMs = (minutes > 0 ? minutes : 30) * 60 * 1000
  const savedAt = Number(forecast && forecast.savedAt) || 0
  if (savedAt > 0 && Number(now) - savedAt < freshMs) return false
  return true
}

/** True when a saved forecast is clearly old. */
export function isStale(savedAt, now, staleMs) {
  if (!savedAt) return false
  const age = Number(now) - Number(savedAt)
  const limit = staleMs === undefined ? STALE_MS : Number(staleMs)
  return isFinite(age) && age > limit
}

/** Length of the day in minutes from 'HH:MM' sunrise and sunset values. */
export function dayLengthMinutes(sunrise, sunset) {
  const from = clockMinutes(sunrise)
  const to = clockMinutes(sunset)
  if (from === null || to === null) return null
  const diff = to - from
  if (diff > 0) return diff
  if (diff + 1440 > 0) return diff + 1440
  return null
}

/** Day length text, for example '9 h 45 min'. */
export function dayLengthText(sunrise, sunset, t) {
  const minutes = dayLengthMinutes(sunrise, sunset)
  if (minutes === null) return ''
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h <= 0) return t('durMin', { m })
  return t('durHm', { h, m })
}

function clockMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || '').trim())
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h > 23 || m > 59) return null
  return h * 60 + m
}

/** i18n keys of the eight moon phases, in lunar order. */
export const MOON_KEYS = [
  'moonNew',
  'moonWaxingCrescent',
  'moonFirstQuarter',
  'moonWaxingGibbous',
  'moonFull',
  'moonWaningGibbous',
  'moonLastQuarter',
  'moonWaningCrescent',
]

/** Moon phase 0..7 for a date (0 = new moon, 4 = full moon), or -1. */
export function moonPhaseIndex(date) {
  const time = date instanceof Date ? date.getTime() : new Date(date === undefined ? Date.now() : date).getTime()
  if (!isFinite(time)) return -1
  // A known new moon: 2000-01-06 18:14 UTC. One lunar month is 29.530588853 days.
  const known = Date.UTC(2000, 0, 6, 18, 14)
  const month = 29.530588853 * 86400000
  let age = (time - known) % month
  if (age < 0) age += month
  return Math.floor((age / month) * 8 + 0.5) % 8
}

/** i18n key of the moon phase for a date, or '' when the date is bad. */
export function moonPhaseKey(date) {
  const index = moonPhaseIndex(date)
  return index < 0 ? '' : MOON_KEYS[index]
}

/** Rain amounts for each 15-minute step, for example '0.2 · 0 · 0.5 mm'. */
export function nowcastSlots(steps, rainText, dryLabel) {
  if (!Array.isArray(steps) || !steps.length) return ''
  const dry = dryLabel === undefined ? '0' : String(dryLabel)
  return steps.map((value) => rainText(value) || dry).join(' · ')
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
