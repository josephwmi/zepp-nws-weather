import { createWidget, widget, align } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push, replace } from '@zos/router'
import { notify } from '@zos/notification'
import { clearCoords, clearPlaces, loadCoords, loadForecast, loadPlaces, saveCoords, savePlace } from '../utils/cache'
import { t, LANG_NAMES, LANGS } from '../utils/i18n'
import { UNITS, WIND_UNITS } from '../utils/units'
import {
  loadSettings,
  saveSettings,
  REFRESH_OPTIONS,
  QUIET_OPTIONS,
  SEVERITY_OPTIONS,
  WIDGET_TAPS,
} from '../utils/settings'
import { placeAddStatus } from '../utils/format'
import { enableAlerts, stopAlerts } from '../utils/background'
import { themeColors } from '../utils/theme'

const NOTICE_KEYS = ['placeSaved', 'placeExists', 'placesFull', 'alertsOn', 'alertsFailed', 'testSent', 'testFailed']

// Places and settings. A tap on the place name on the main page opens this page.
// Each setting is one row: a tap shows the next value.
Page({
  onInit(params) {
    this.settings = loadSettings()
    this.places = loadPlaces()
    this.forecast = loadForecast()
    this.coords = loadCoords()
    let notice = ''
    try {
      const value = params ? JSON.parse(params) : null
      if (value && typeof value.notice === 'string') notice = value.notice
      else if (value && value.saved) notice = 'placeSaved'
    } catch (error) {
      notice = ''
    }
    this.notice = NOTICE_KEYS.indexOf(notice) >= 0 ? notice : ''
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    // Center the 480 x 480 design area on taller square screens.
    const top = Math.max(0, Math.round((screen.height - 480 * (screen.width / 480)) / 2))
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

    createWidget(widget.TEXT, {
      x: px(40),
      y: px(22) + top,
      w: px(400),
      h: px(38),
      color: COLORS.white,
      text_size: px(25),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('menuTitle'),
    })
    createWidget(widget.TEXT, {
      x: px(40),
      y: px(62) + top,
      w: px(400),
      h: px(24),
      color: this.notice === 'placeSaved' || this.notice === 'alertsOn' || this.notice === 'testSent' ? COLORS.accent : COLORS.warn,
      text_size: px(19),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: this.notice ? say(this.notice) : '',
    })

    const settings = this.settings
    const pinned = settings.place === 'pinned'
    const coords = this.coords
    const rows = []
    rows.push({ kind: 'gps', label: say('useGps') + (pinned ? '' : '  \u2713') })
    rows.push({ kind: 'search', label: say('searchTitle') })
    this.places.forEach((place) => {
      const here = pinned && coords && Math.abs(place.lat - coords.lat) < 0.001 && Math.abs(place.lon - coords.lon) < 0.001
      const name = place.label || `${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`
      rows.push({ kind: 'place', label: name + (here ? '  \u2713' : ''), lat: place.lat, lon: place.lon })
    })
    if (coords) rows.push({ kind: 'save', label: say('savePlace') })
    if (this.places.length) rows.push({ kind: 'clear', label: say('clearPlaces') })
    rows.push({ kind: 'lang', label: `${say('language')}: ${LANG_NAMES[lang] || lang}` })
    rows.push({ kind: 'units', label: `${say('unitsLabel')}: ${unitName(say, settings.units)}` })
    rows.push({ kind: 'size', label: `${say('textSize')}: ${settings.big ? say('sizeLarge') : say('sizeNormal')}` })
    rows.push({ kind: 'wind', label: `${say('windLabel')}: ${windName(say, settings.wind)}` })
    rows.push({
      kind: 'contrast',
      label: `${say('contrastLabel')}: ${settings.contrast ? say('contrastHigh') : say('contrastNormal')}`,
    })
    rows.push({ kind: 'refresh', label: `${say('refreshLabel')}: ${say('refreshMin', { n: settings.refreshMin })}` })
    rows.push({ kind: 'widgetPlace', label: `${say('widgetPlaceLabel')}: ${widgetPlaceName(say, settings.widgetPlace, this.places)}` })
    rows.push({ kind: 'widgetTap', label: `${say('widgetTapLabel')}: ${tapName(say, settings.widgetTap)}` })
    rows.push({ kind: 'alerts', label: `${say('alertsSetting')}: ${settings.alerts ? say('valueOn') : say('valueOff')}` })
    rows.push({ kind: 'alertLevel', label: `${say('alertLevelLabel')}: ${levelName(say, settings.minSeverity)}` })
    rows.push({ kind: 'quiet', label: `${say('quietLabel')}: ${quietName(say, settings.quiet)}` })
    rows.push({ kind: 'test', label: say('testWarning') })
    rows.push({ kind: 'help', label: say('help') })

    // Larger touch rows in Large text mode and for Japanese text.
    const rowH = settings.big || lang === 'ja' ? 70 : 62
    const labelSize = settings.big ? 23 : 21
    createWidget(widget.SCROLL_LIST, {
      x: px(44),
      y: px(94) + top,
      w: px(392),
      h: px(360),
      item_space: px(8),
      snap_to_center: true,
      item_config: [
        {
          item_height: px(rowH),
          item_bg_color: COLORS.row,
          item_bg_radius: px(20),
          text_view: [
            {
              x: px(22),
              y: px(Math.round((rowH - 32) / 2)),
              w: px(348),
              h: px(32),
              color: COLORS.white,
              text_size: px(labelSize),
              key: 'label',
            },
          ],
          text_view_count: 1,
        },
      ],
      item_config_count: 1,
      data_array: rows,
      data_count: rows.length,
      item_click_func: (list, index) => this.tap(rows[index]),
    })
  },

  tap(row) {
    if (!row) return
    const settings = this.settings
    if (row.kind === 'gps') {
      saveSettings({ place: 'gps' })
      clearCoords()
      replace({ url: 'page/index' })
      return
    }
    if (row.kind === 'search') {
      push({ url: 'page/search' })
      return
    }
    if (row.kind === 'place') {
      saveSettings({ place: 'pinned' })
      saveCoords(row.lat, row.lon)
      replace({ url: 'page/index' })
      return
    }
    if (row.kind === 'save') {
      const coords = this.coords
      if (!coords) return
      const label = (this.forecast && this.forecast.locationLabel) || ''
      const place = { lat: coords.lat, lon: coords.lon, label }
      const status = placeAddStatus(this.places, place)
      if (status === 'duplicate' || status === 'full') {
        replace({ url: 'page/menu', params: JSON.stringify({ notice: status === 'duplicate' ? 'placeExists' : 'placesFull' }) })
        return
      }
      savePlace(place)
      replace({ url: 'page/menu', params: JSON.stringify({ notice: 'placeSaved' }) })
      return
    }
    if (row.kind === 'clear') {
      clearPlaces()
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'lang') {
      const next = LANGS[(LANGS.indexOf(settings.lang) + 1) % LANGS.length]
      saveSettings({ lang: next })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'units') {
      const next = UNITS[(UNITS.indexOf(settings.units) + 1) % UNITS.length]
      saveSettings({ units: next })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'size') {
      saveSettings({ big: !settings.big })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'wind') {
      saveSettings({ wind: nextOf(WIND_UNITS, settings.wind) })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'contrast') {
      saveSettings({ contrast: !settings.contrast })
      // The main page builds its widgets with the theme colours, so reopen it.
      replace({ url: 'page/index' })
      return
    }
    if (row.kind === 'refresh') {
      saveSettings({ refreshMin: nextOf(REFRESH_OPTIONS, settings.refreshMin) })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'widgetPlace') {
      const options = [-1]
      for (let i = 0; i < this.places.length; i += 1) options.push(i)
      const current = options.indexOf(Number(settings.widgetPlace)) >= 0 ? Number(settings.widgetPlace) : -1
      const at = options.indexOf(current)
      saveSettings({ widgetPlace: options[(at + 1) % options.length] })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'widgetTap') {
      saveSettings({ widgetTap: nextOf(WIDGET_TAPS, settings.widgetTap) })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'alerts') {
      this.tapAlerts()
      return
    }
    if (row.kind === 'alertLevel') {
      saveSettings({ minSeverity: nextOf(SEVERITY_OPTIONS, settings.minSeverity) })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'quiet') {
      saveSettings({ quiet: nextOf(QUIET_OPTIONS, settings.quiet) })
      replace({ url: 'page/menu' })
      return
    }
    if (row.kind === 'test') {
      this.testWarning()
      return
    }
    if (row.kind === 'help') {
      push({ url: 'page/help' })
    }
  },

  testWarning() {
    const lang = this.settings.lang
    const say = (key) => t(lang, key)
    let ok = false
    try {
      const id = notify({
        title: say('warnTestTitle'),
        content: say('warnTestBody'),
        actions: [{ text: say('openApp'), file: 'page/index' }],
        vibrate: 5,
      })
      ok = Boolean(id)
    } catch (error) {
      ok = false
    }
    replace({ url: 'page/menu', params: JSON.stringify({ notice: ok ? 'testSent' : 'testFailed' }) })
  },

  tapAlerts() {
    if (this.settings.alerts) {
      saveSettings({ alerts: false })
      stopAlerts()
      replace({ url: 'page/menu' })
      return
    }
    saveSettings({ alerts: true })
    enableAlerts((ok) => {
      if (!ok) saveSettings({ alerts: false })
      replace({ url: 'page/menu', params: JSON.stringify({ notice: ok ? 'alertsOn' : 'alertsFailed' }) })
    })
  },
})

function unitName(say, units) {
  if (units === 'f') return say('unitF')
  if (units === 'c') return say('unitC')
  return say('unitAuto')
}

function nextOf(list, current) {
  const index = list.indexOf(current)
  return list[(index + 1) % list.length]
}

function windName(say, wind) {
  if (wind === 'mph') return say('windMph')
  if (wind === 'km/h') return say('windKmh')
  if (wind === 'm/s') return say('windMs')
  if (wind === 'kn') return say('windKn')
  return say('windAuto')
}

function widgetPlaceName(say, index, places) {
  const at = Number(index)
  if (Number.isInteger(at) && at >= 0 && places[at]) {
    const place = places[at]
    return short(place.label || `${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`, 18)
  }
  return say('widgetCurrent')
}

function tapName(say, tap) {
  if (tap === 'days') return say('tapDays')
  if (tap === 'hours') return say('tapHours')
  if (tap === 'alerts') return say('tapAlerts')
  return say('tapApp')
}

function levelName(say, level) {
  if (level === 'moderate') return `${say('sevModerate')}+`
  if (level === 'severe') return `${say('sevSevere')}+`
  if (level === 'extreme') return `${say('sevExtreme')}`
  return say('levelAny')
}

function quietName(say, quiet) {
  if (quiet === '22-7') return say('quiet227')
  if (quiet === '23-8') return say('quiet238')
  if (quiet === '0-7') return say('quiet07')
  return say('quietOff')
}

function short(text, max) {
  const clean = String(text || '')
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}
