import { getStore } from './store'

const KEY = 'weather.settings.v1'

// lang: 'en' | 'de' | 'es' | 'fr'
// units: 'auto' (provider units) | 'f' | 'c'
// big: larger text on the main page, the week list and the text page
// place: 'gps' follows the watch position, 'pinned' uses the saved place
// alerts: background warnings while the app is closed
export const DEFAULT_SETTINGS = { lang: 'en', units: 'auto', big: false, place: 'gps', alerts: false }

export function loadSettings() {
  const saved = read(KEY)
  const value = saved && typeof saved === 'object' ? saved : {}
  const lang = ['en', 'de', 'es', 'fr'].indexOf(value.lang) >= 0 ? value.lang : DEFAULT_SETTINGS.lang
  const units = ['auto', 'f', 'c'].indexOf(value.units) >= 0 ? value.units : DEFAULT_SETTINGS.units
  const place = value.place === 'pinned' ? 'pinned' : 'gps'
  return { lang, units, big: value.big === true, place, alerts: value.alerts === true }
}

/** Save a part of the settings and return the full, saved set. */
export function saveSettings(patch) {
  const next = Object.assign({}, loadSettings(), patch || {})
  write(KEY, next)
  return next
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
    // Storage full or unavailable: the copy in memory is still used.
  }
}
