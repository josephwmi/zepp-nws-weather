import { LANGS } from './i18n'
import { UNITS, WIND_UNITS } from './units'
import { getStore } from './store'

const KEY = 'weather.settings.v1'

export const REFRESH_OPTIONS = [30, 60, 120]
export const QUIET_OPTIONS = ['off', '22-7', '23-8', '0-7']
export const SEVERITY_OPTIONS = ['any', 'moderate', 'severe', 'extreme']
export const WIDGET_TAPS = ['app', 'days', 'hours', 'alerts']

// lang: 'en' | 'de' | 'es' | 'fr' | 'it' | 'pt' | 'nl' | 'ja'
// units: 'auto' (provider units) | 'f' | 'c'
// wind: 'auto' (follows the temperature unit) | 'mph' | 'km/h' | 'm/s' | 'kn'
// big: larger text on the main page, the week list and the text page
// place: 'gps' follows the watch position, 'pinned' uses the saved place
// alerts: background warnings while the app is closed
// contrast: high contrast colours for outdoor use
// minSeverity: lowest warning severity that sends a notification
// quiet: quiet hours for warning notifications, for example '22-7'
// refreshMin: how often the background service gets a new forecast
// widgetPlace: -1 shows the current place, 0..4 shows a saved place
// widgetTap: page that opens when the widget is tapped
const DEFAULT_SETTINGS = {
  lang: 'en',
  units: 'auto',
  wind: 'auto',
  big: false,
  place: 'gps',
  alerts: false,
  contrast: false,
  minSeverity: 'any',
  quiet: 'off',
  refreshMin: 30,
  widgetPlace: -1,
  widgetTap: 'app',
}

export function loadSettings() {
  const saved = read(KEY)
  const value = saved && typeof saved === 'object' ? saved : {}
  const lang = LANGS.indexOf(value.lang) >= 0 ? value.lang : DEFAULT_SETTINGS.lang
  const units = UNITS.indexOf(value.units) >= 0 ? value.units : DEFAULT_SETTINGS.units
  const wind = WIND_UNITS.indexOf(value.wind) >= 0 ? value.wind : DEFAULT_SETTINGS.wind
  const place = value.place === 'pinned' ? 'pinned' : 'gps'
  const minSeverity = SEVERITY_OPTIONS.indexOf(value.minSeverity) >= 0 ? value.minSeverity : DEFAULT_SETTINGS.minSeverity
  const quiet = QUIET_OPTIONS.indexOf(value.quiet) >= 0 ? value.quiet : DEFAULT_SETTINGS.quiet
  const refreshMin = REFRESH_OPTIONS.indexOf(Number(value.refreshMin)) >= 0 ? Number(value.refreshMin) : DEFAULT_SETTINGS.refreshMin
  const index = Number(value.widgetPlace)
  const widgetPlace = Number.isInteger(index) && index >= 0 && index <= 4 ? index : -1
  const widgetTap = WIDGET_TAPS.indexOf(value.widgetTap) >= 0 ? value.widgetTap : DEFAULT_SETTINGS.widgetTap
  return {
    lang,
    units,
    wind,
    big: value.big === true,
    place,
    alerts: value.alerts === true,
    contrast: value.contrast === true,
    minSeverity,
    quiet,
    refreshMin,
    widgetPlace,
    widgetTap,
  }
}

/** Save a part of the settings and return the full, saved set. */
export function saveSettings(patch) {
  const next = Object.assign({}, loadSettings(), patch || {})
  write(KEY, next)
  return next
}

/** Fresh window of the saved forecast in milliseconds. */
export function refreshMs(settings) {
  const value = Number(settings && settings.refreshMin)
  const minutes = REFRESH_OPTIONS.indexOf(value) >= 0 ? value : DEFAULT_SETTINGS.refreshMin
  return minutes * 60 * 1000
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
