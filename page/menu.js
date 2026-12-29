import { createWidget, widget, align } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push, replace } from '@zos/router'
import { clearCoords, clearPlaces, loadCoords, loadForecast, loadPlaces, saveCoords, savePlace } from '../utils/cache'
import { t, LANG_NAMES, LANGS } from '../utils/i18n'
import { UNITS } from '../utils/units'
import { loadSettings, saveSettings } from '../utils/settings'
import { placeAddStatus } from '../utils/format'
import { enableAlerts, stopAlerts } from '../utils/background'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
  warn: 0xffb74d,
  row: 0x18213a,
}

const NOTICE_KEYS = ['placeSaved', 'placeExists', 'placesFull', 'alertsOn', 'alertsFailed']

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
      color: this.notice === 'placeSaved' || this.notice === 'alertsOn' ? COLORS.accent : COLORS.warn,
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
    rows.push({ kind: 'alerts', label: `${say('alertsSetting')}: ${settings.alerts ? say('valueOn') : say('valueOff')}` })
    rows.push({ kind: 'help', label: say('help') })

    createWidget(widget.SCROLL_LIST, {
      x: px(44),
      y: px(94) + top,
      w: px(392),
      h: px(360),
      item_space: px(8),
      snap_to_center: true,
      item_config: [
        {
          item_height: px(62),
          item_bg_color: COLORS.row,
          item_bg_radius: px(20),
          text_view: [
            { x: px(22), y: px(15), w: px(348), h: px(32), color: COLORS.white, text_size: px(22), key: 'label' },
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
    if (row.kind === 'alerts') {
      this.tapAlerts()
      return
    }
    if (row.kind === 'help') {
      push({ url: 'page/help' })
    }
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
