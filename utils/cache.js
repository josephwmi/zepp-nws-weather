import { addPlace } from './format'
import { getStore } from './store'

const FORECAST_KEY = 'weather.forecast.v1'
const COORDS_KEY = 'weather.coords.v1'
const PLACES_KEY = 'weather.places.v1'
const LOCATION_INFO_KEY = 'weather.locationinfo.v1'
const IP_CACHE_KEY = 'weather.ip.v1'
const PLACE_FORECAST_KEY = 'weather.placeforecast.v1'
const LAST_ERROR_KEY = 'weather.lasterror.v1'

// A saved forecast is used again while it is this young. Long press refetches.
// Older data stays on the screen with an age line next to the source name.
export const FRESH_MS = 30 * 60 * 1000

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
export function isFresh(forecast, freshMs) {
  if (!forecast || !forecast.savedAt) return false
  const windowMs = Number(freshMs) > 0 ? Number(freshMs) : FRESH_MS
  return Date.now() - forecast.savedAt <= windowMs
}

/** Saved forecast of a saved place, so the widget can show that place. */
export function savePlaceForecast(lat, lon, forecast) {
  const key = placeKey(lat, lon)
  if (!key) return
  const map = read(PLACE_FORECAST_KEY)
  const next = map && typeof map === 'object' ? map : {}
  next[key] = Object.assign({}, forecast, { savedAt: forecast && forecast.savedAt ? forecast.savedAt : Date.now() })
  write(PLACE_FORECAST_KEY, next)
}

export function loadPlaceForecast(lat, lon) {
  const key = placeKey(lat, lon)
  if (!key) return null
  const map = read(PLACE_FORECAST_KEY)
  return map && typeof map === 'object' && map[key] ? map[key] : null
}

function placeKey(lat, lon) {
  const a = Number(lat)
  const b = Number(lon)
  if (!isFinite(a) || !isFinite(b)) return ''
  return `${a.toFixed(3)},${b.toFixed(3)}`
}

/** Last weather or connection error, shown on the Help page. */
export function saveLastError(message) {
  const text = String(message || '').trim()
  if (!text) return
  write(LAST_ERROR_KEY, { message: text.slice(0, 180), at: Date.now() })
}

export function loadLastError() {
  const value = read(LAST_ERROR_KEY)
  if (!value || typeof value !== 'object' || !value.message) return null
  return { message: String(value.message), at: Number(value.at) || 0 }
}

export function loadCoords() {
  const coords = read(COORDS_KEY)
  if (!coords || typeof coords.lat !== 'number' || typeof coords.lon !== 'number') return null
  return {
    lat: coords.lat,
    lon: coords.lon,
    at: Number(coords.at) || 0,
    approx: coords.approx === true,
    city: typeof coords.city === 'string' ? coords.city : '',
  }
}

/** `approx` is true for a position from the phone internet address, not GPS. */
export function saveCoords(lat, lon, approx, city) {
  write(COORDS_KEY, { lat, lon, at: Date.now(), approx: approx === true, city: city ? String(city) : '' })
}

/** Saved approximate answer from the phone IP geolocation service. */
export function loadIpCache() {
  const cache = read(IP_CACHE_KEY)
  if (!cache || typeof cache.lat !== 'number' || typeof cache.lon !== 'number') return null
  return {
    lat: cache.lat,
    lon: cache.lon,
    at: Number(cache.at) || 0,
    city: typeof cache.city === 'string' ? cache.city : '',
  }
}

export function saveIpCache(lat, lon, city) {
  write(IP_CACHE_KEY, { lat, lon, at: Date.now(), city: city ? String(city) : '' })
}

/** Short state for the Help page: permission and GPS status codes. */
export function loadLocationInfo() {
  const info = read(LOCATION_INFO_KEY)
  return info && typeof info === 'object' ? info : null
}

export function saveLocationInfo(info) {
  write(LOCATION_INFO_KEY, Object.assign({}, info, { at: Date.now() }))
}

/** The "Use my GPS" action forgets the saved position, so the GPS fix is used. */
export function clearCoords() {
  try {
    getStore().removeItem(COORDS_KEY)
  } catch (error) {
    // Nothing to clear.
  }
}

export function loadPlaces() {
  const places = read(PLACES_KEY)
  if (!Array.isArray(places)) return []
  return places.filter((item) => item && typeof item.lat === 'number' && typeof item.lon === 'number')
}

/** Add a place and return the new list. A full list or a duplicate is not changed. */
export function savePlace(place) {
  const next = addPlace(loadPlaces(), place)
  write(PLACES_KEY, next)
  return next
}

export function clearPlaces() {
  write(PLACES_KEY, [])
}

function read(key) {
  try {
    const raw = getStore().getItem(key)
    if (!raw) return null
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (error) {
    return null
  }
}

function write(key, value) {
  try {
    getStore().setItem(key, JSON.stringify(value))
  } catch (error) {
    // Storage full or unavailable: the fresh copy in memory is still used.
  }
}
