import { localStorage } from '@zos/storage'

const FORECAST_KEY = 'weather.forecast.v1'
const COORDS_KEY = 'weather.coords.v1'

// A saved forecast is used again while it is this young. Long press refetches.
const FRESH_MS = 30 * 60 * 1000

export function loadForecast() {
  return read(FORECAST_KEY)
}

/** Store the forecast with the time it was saved, and return the stored copy. */
export function saveForecast(forecast) {
  const copy = Object.assign({}, forecast, { savedAt: Date.now() })
  write(FORECAST_KEY, copy)
  return copy
}

/** A forecast with no time stamp is old, so the app asks again. */
export function isFresh(forecast) {
  if (!forecast || !forecast.savedAt) return false
  return Date.now() - forecast.savedAt <= FRESH_MS
}

export function loadCoords() {
  const coords = read(COORDS_KEY)
  if (!coords || typeof coords.lat !== 'number' || typeof coords.lon !== 'number') return null
  return coords
}

export function saveCoords(lat, lon) {
  write(COORDS_KEY, { lat, lon, at: Date.now() })
}

function read(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (error) {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    // Storage full or unavailable: the fresh copy in memory is still used.
  }
}
