import { createWidget, widget, prop, align, text_style, getTextLayout } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push } from '@zos/router'
import { queryPermission, requestPermission } from '@zos/app'
import { Geolocation, Vibrator, VIBRATOR_SCENE_SHORT_STRONG } from '@zos/sensor'
import { BasePage } from '@zeppos/zml/base-page'
import {
  isFresh,
  loadCoords,
  loadForecast,
  loadIpCache,
  saveCoords,
  saveForecast,
  saveIpCache,
  saveLastError,
  saveLocationInfo,
  savePlaceForecast,
} from '../utils/cache'
import { cacheIsFresh, createLocationFlow, decimalOf, validPoint } from '../utils/location'
import { shortForecast } from '../utils/text'
import { t } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings, refreshMs } from '../utils/settings'
import { ageText, inQuietHours, isStale, needsAutoRefresh, newAlertEventsAtLevel, nowcastText } from '../utils/format'
import { conditionText } from '../utils/conditions'
import { ensureAlerts } from '../utils/background'
import { themeColors } from '../utils/theme'

// The condition line has 340 px. 22 characters at 25 px keeps
// "Scattered Snow Showers" whole. The large text layout uses 32 px, so it
// keeps fewer characters.
const MAIN_TEXT_MAX = 22
const BIG_TEXT_MAX = 17
// The smallest size for the one-line extra rows. Long text shrinks to fit
// the text box instead of clipping at the sides.
const LINE_MIN_SIZE = 14

const LOCATION_PERMISSION = 'device:os.geolocation'
// Wait this long for the permission answer before the approximate fallback.
const PERMISSION_WAIT_MS = 30000
// Check once a minute while the page stays open whether the forecast is old.
const AUTO_CHECK_MS = 60 * 1000
// After a failed automatic refresh, wait before the next try.
const AUTO_RETRY_MS = 5 * 60 * 1000

const BOX = {
  x: px(70),
  w: px(340),
  align_h: align.CENTER_H,
  align_v: align.CENTER_V,
}

// Main page boxes in design units (480 wide), the same units as px().
const NORMAL = {
  loc: { y: 42, h: 26, s: 23 },
  temp: { y: 70, h: 88, s: 68 },
  cond: { y: 160, h: 30, s: 25 },
  hilo: { y: 192, h: 26, s: 23 },
  wind: { y: 220, h: 24, s: 21 },
  extra: { y: 246, h: 24, s: 21 },
  sun: { y: 272, h: 24, s: 21 },
  alert: { y: 298, h: 50, s: 20 },
  rain: { y: 311, h: 26, s: 21 },
  source: { y: 350, h: 22, s: 18 },
  button: { y: 378, h: 52, s: 23 },
}

// The large text layout has bigger letters and fewer lines: the feel
// temperature, humidity, dew point, sun times, UV, air quality and rain line
// stay on the normal layout only.
const BIG = {
  loc: { y: 36, h: 28, s: 26 },
  temp: { y: 66, h: 96, s: 82 },
  cond: { y: 164, h: 38, s: 32 },
  hilo: { y: 206, h: 30, s: 26 },
  wind: { y: 240, h: 28, s: 24 },
  alert: { y: 276, h: 56, s: 22 },
  source: { y: 344, h: 24, s: 20 },
  button: { y: 378, h: 52, s: 26 },
}

const ui = {}

Page(
  BasePage({
    state: { forecast: null, coords: null, message: '', busy: false },

    onInit() {
      this.settings = loadSettings()
      this.state.coords = loadCoords()
      this.state.forecast = loadForecast()
      // Message keys for utils/i18n.js, for example 'locating' or 'nwsDown'.
      this.state.message = this.state.forecast ? '' : 'locating'
      this.geo = null
      this.onGeo = null
      this.flow = null
      this.approxBusy = false
      this.searching = false
      this.searchDots = 1
      this.searchTimer = null
      this.permissionTimer = null
      this.permission = '--'
      this.gpsState = '--'
      this.lastAutoTry = 0
      this.autoTimer = null
      this.destroyed = false
    },

    build() {
      const screen = getDeviceInfo()
      const COLORS = themeColors(this.settings)
      const L = this.settings.big ? BIG : NORMAL
      // Center the 480 x 480 design area on taller square screens.
      const top = Math.max(0, Math.round((screen.height - 480 * (screen.width / 480)) / 2))
      createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

      // A tap on the place name opens the places and settings page.
      ui.loc = createWidget(widget.TEXT, { ...BOX, ...rect(L.loc, top), text_size: px(L.loc.s), color: COLORS.grey, text: '', click_up: () => push({ url: 'page/menu' }) })
      // A tap on the temperature opens the next 12 hours.
      ui.temp = createWidget(widget.TEXT, { ...BOX, ...rect(L.temp, top), text_size: px(L.temp.s), color: COLORS.white, text: '--', click_up: () => this.openHours() })
      // A tap on the condition name opens today's NWS text forecast.
      ui.cond = createWidget(widget.TEXT, {
        ...BOX,
        ...rect(L.cond, top),
        text_size: px(L.cond.s),
        color: COLORS.white,
        text: '',
        click_up: () => this.openText(),
      })
      // A tap on the high / low line opens the 7-day temperature chart.
      ui.hilo = createWidget(widget.TEXT, { ...BOX, ...rect(L.hilo, top), text_size: px(L.hilo.s), color: COLORS.accent, text: '', click_up: () => push({ url: 'page/chart' }) })
      ui.wind = createWidget(widget.TEXT, { ...BOX, ...rect(L.wind, top), text_size: px(L.wind.s), color: COLORS.grey, text: '' })
      ui.extra = L.extra
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.extra, top), text_size: px(L.extra.s), color: COLORS.grey, text: '' })
        : null
      ui.sun = L.sun
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.sun, top), text_size: px(L.sun.s), color: COLORS.accent, text: '' })
        : null
      // The rain line and the alert line share the same area. Create the rain
      // line first so an alert on top receives the tap.
      ui.rain = L.rain
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.rain, top), text_size: px(L.rain.s), color: COLORS.accent, text: '' })
        : null
      ui.alert = createWidget(widget.TEXT, {
        ...BOX,
        ...rect(L.alert, top),
        text_size: px(L.alert.s),
        color: COLORS.warn,
        text_style: text_style.WRAP,
        text: '',
        click_up: () => {
          if (alertOf(this.state.forecast)) this.openAlerts()
        },
      })
      // A tap on the source line gets a new forecast.
      ui.source = createWidget(widget.TEXT, {
        ...BOX,
        ...rect(L.source, top),
        text_size: px(L.source.s),
        color: COLORS.grey,
        text: '',
        click_up: () => this.sourceTap(),
      })

      if (this.settings.big) {
        createWidget(widget.BUTTON, {
          x: px(100),
          y: px(L.button.y) + top,
          w: px(135),
          h: px(L.button.h),
          radius: px(L.button.h / 2),
          normal_color: COLORS.button,
          press_color: COLORS.buttonPress,
          color: COLORS.white,
          text_size: px(L.button.s),
          text: t(this.settings.lang, 'moreTitle'),
          click_func: () => push({ url: 'page/more' }),
        })
        createWidget(widget.BUTTON, {
          x: px(245),
          y: px(L.button.y) + top,
          w: px(135),
          h: px(L.button.h),
          radius: px(L.button.h / 2),
          normal_color: COLORS.button,
          press_color: COLORS.buttonPress,
          color: COLORS.white,
          text_size: px(L.button.s),
          text: t(this.settings.lang, 'days7'),
          click_func: () => push({ url: 'page/days' }),
          longpress_func: () => this.loadWeather(true),
        })
      } else {
        createWidget(widget.BUTTON, {
          x: px(120),
          y: px(L.button.y) + top,
          w: px(240),
          h: px(L.button.h),
          radius: px(L.button.h / 2),
          normal_color: COLORS.button,
          press_color: COLORS.buttonPress,
          color: COLORS.white,
          text_size: px(L.button.s),
          text: t(this.settings.lang, 'days7'),
          click_func: () => push({ url: 'page/days' }),
          longpress_func: () => this.loadWeather(true),
        })
      }

      this.render()
      // The week list and the unit setting are ready before the first GPS fix.
      this.startLocation()
      this.loadWeather(false)
      this.startAutoRefresh()
      ensureAlerts()
    },

    onResume() {
      // Settings can change on the menu page while this page stays open.
      this.settings = loadSettings()
      if (!this.destroyed) this.render()
      const refreshing = this.flow ? this.flow.refreshApprox() : false
      if (!refreshing) this.autoRefresh()
    },

    startAutoRefresh() {
      if (this.autoTimer) return
      this.autoTimer = setInterval(() => this.autoRefresh(), AUTO_CHECK_MS)
    },

    // A forecast that becomes old while the page is open is fetched again.
    autoRefresh() {
      if (this.destroyed || this.state.busy) return
      const forecast = this.state.forecast
      if (!forecast || !this.state.coords) return
      const now = Date.now()
      if (!needsAutoRefresh(forecast, now, refreshMs(this.settings), this.lastAutoTry, AUTO_RETRY_MS)) return
      this.lastAutoTry = now
      this.loadWeather(true, true)
    },

    // A tap on the source line uses the approximate position during a GPS
    // search, or gets a new forecast at any other time.
    sourceTap() {
      if (this.canUseApprox()) {
        this.useApproxPosition()
        return
      }
      this.loadWeather(true)
    },

    // The user chose the approximate position while GPS is still searching.
    useApproxPosition() {
      if (this.destroyed || this.settings.place === 'pinned') return
      this.requestApproxLocation(true, true, true)
    },

    // True while a GPS search runs and no real GPS position is saved.
    canUseApprox() {
      if (!this.searching || this.approxBusy || this.settings.place === 'pinned') return false
      if (this.state.coords && this.state.coords.approx !== true) return false
      return !this.flow || this.flow.active() || !this.state.coords
    },

    // The watch follows the GPS unless the user picked a saved place.
    startLocation() {
      if (this.settings.place === 'pinned') return
      this.flow = createLocationFlow({
        gpsStatus: () => this.geoStatus(),
        getCoords: () => this.state.coords,
        requestApprox: (reloadOnFail, force) => this.requestApproxLocation(reloadOnFail, force),
        onGpsFix: (lat, lon, moved) => this.gpsFix(lat, lon, moved),
        onDone: () => this.stopSearch(),
      })
      this.startSearch()
      this.askLocationPermission()
    },

    // Moving dots show that the watch or the phone looks for the position.
    startSearch() {
      if (this.destroyed || this.searching || this.settings.place === 'pinned') return
      this.searching = true
      this.searchDots = 1
      if (!this.searchTimer) {
        this.searchTimer = setInterval(() => {
          if (this.destroyed) return
          this.searchDots = (this.searchDots % 3) + 1
          this.render()
        }, 500)
      }
      this.render()
    },

    stopSearch() {
      if (!this.searching && !this.searchTimer) return
      this.searching = false
      if (this.searchTimer) {
        clearInterval(this.searchTimer)
        this.searchTimer = null
      }
      if (!this.destroyed) this.render()
    },

    // Ask for the location permission first. A missing permission is a common
    // reason why the GPS sensor never gives a fix.
    askLocationPermission() {
      let value = 1
      try {
        if (typeof queryPermission === 'function') {
          const answer = queryPermission({ permissions: [LOCATION_PERMISSION] })
          if (Array.isArray(answer) && answer.length) value = Number(answer[0])
        }
      } catch (error) {
        value = 1
      }

      if (value === 2) {
        this.permission = '2'
        this.updateLocationInfo()
        this.beginGps()
        return
      }

      if (value === 0 && typeof requestPermission === 'function') {
        let settled = false
        const finish = (granted) => {
          if (settled) return
          settled = true
          if (this.permissionTimer) {
            clearTimeout(this.permissionTimer)
            this.permissionTimer = null
          }
          if (granted) {
            this.permission = '2'
            this.updateLocationInfo()
            this.beginGps()
          } else {
            this.gpsDenied()
          }
        }
        try {
          const result = requestPermission({
            permissions: [LOCATION_PERMISSION],
            callback: (answer) => finish(Array.isArray(answer) && Number(answer[0]) === 2),
          })
          if (result === 2) {
            finish(true)
            return
          }
          if (result === 0) {
            // The permission dialog is open. If it gives no answer, for example
            // on the emulator, use the approximate position after a short wait.
            // A late permission grant still starts the GPS sensor.
            this.permissionTimer = setTimeout(() => {
              this.permissionTimer = null
              if (this.destroyed || settled) return
              this.gpsDenied('?')
            }, PERMISSION_WAIT_MS)
            return
          }
        } catch (error) {
          // Fall through to the denied path.
        }
        finish(false)
        return
      }

      if (value === 0) {
        this.gpsDenied()
        return
      }

      // Unknown permission state on this firmware: try the sensor as before.
      this.permission = '1'
      this.updateLocationInfo()
      this.beginGps()
    },

    beginGps() {
      if (this.destroyed || this.settings.place === 'pinned') return
      try {
        this.geo = new Geolocation()
      } catch (error) {
        this.geo = null
        this.gpsState = '--'
        this.updateLocationInfo()
        if (this.flow) this.flow.gpsUnavailable()
        return
      }
      this.onGeo = () => {
        const geo = this.geo
        if (!geo) return
        if (this.geoStatus() !== 'A') return
        const lat = decimalOf(geo.getLatitude({ format: 'DD' }))
        const lon = decimalOf(geo.getLongitude({ format: 'DD' }))
        if (!validPoint(lat, lon)) return
        if (this.flow) this.flow.gpsFix(lat, lon)
      }
      try {
        this.geo.onChange(this.onGeo)
        this.geo.start()
      } catch (error) {
        this.geo = null
        this.gpsState = '--'
        this.updateLocationInfo()
        if (this.flow) this.flow.gpsUnavailable()
        return
      }
      if (this.flow) this.flow.start()
      this.updateLocationInfo()
    },

    // Sensor status: 'A' is positioning in progress, 'V' is invalid.
    geoStatus() {
      let status = 'V'
      if (this.geo) {
        try {
          status = this.geo.getStatus() === 'A' ? 'A' : 'V'
        } catch (error) {
          status = 'V'
        }
      }
      if (status !== this.gpsState) {
        this.gpsState = status
        this.updateLocationInfo()
      }
      return status
    },

    gpsFix(lat, lon, moved) {
      this.gpsState = 'A'
      this.stopSearch()
      this.state.coords = { lat, lon, approx: false, city: '', at: Date.now() }
      this.updateLocationInfo()
      if (moved) {
        saveCoords(lat, lon)
        this.loadWeather(true, true)
      }
    },

    // `permission` is '0' for a denied permission, or '?' when the dialog
    // gave no answer.
    gpsDenied(permission) {
      this.permission = permission || '0'
      this.updateLocationInfo()
      if (!this.state.coords) {
        this.state.message = this.noLocationMessage()
        this.render()
      }
      // GPS is not allowed. Use the phone approximate position instead.
      if (this.flow) this.flow.gpsUnavailable()
      else this.stopSearch()
    },

    updateLocationInfo() {
      saveLocationInfo({
        permission: this.permission,
        gps: this.gpsState,
      })
    },

    noLocationMessage() {
      return this.permission === '0' ? 'gpsDenied' : 'waitingGps'
    },

    // Ask the phone for an approximate position from its internet address.
    // Returns true when a request starts or a saved answer is used.
    // `reloadOnFail` loads the forecast with the saved position if it fails.
    // `force` skips the saved IP answer, for an explicit refresh.
    // `allowWhileGps` is true when the user chose the approximate position.
    requestApproxLocation(reloadOnFail, force, allowWhileGps) {
      if (this.destroyed || this.approxBusy || this.settings.place === 'pinned') return false
      // Never use an approximate position while the GPS sensor is active,
      // unless the user chose it with the action on the source line.
      if (!allowWhileGps && this.geoStatus() === 'A') return false
      const existing = this.state.coords
      // Keep a real GPS fix that is already saved.
      if (existing && existing.approx !== true) return false
      if (!force) {
        const cached = loadIpCache()
        if (cacheIsFresh(cached, Date.now())) {
          this.applyApproxPosition(cached.lat, cached.lon, cached.city)
          return true
        }
      }
      this.approxBusy = true
      this.startSearch()
      this.request({ method: 'LOCATION_APPROX' }, { timeout: 15000 })
        .then((reply) => {
          if (this.destroyed) return
          const data = reply && reply.ok && reply.data
          const lat = data ? Number(data.lat) : NaN
          const lon = data ? Number(data.lon) : NaN
          if (!validPoint(lat, lon)) {
            if (!this.state.coords) {
              this.state.message = this.noLocationMessage()
              this.render()
            } else if (reloadOnFail) {
              this.loadWeather(true, true)
            }
            return
          }
          const city = data.city ? String(data.city) : ''
          saveIpCache(lat, lon, city)
          this.applyApproxPosition(lat, lon, city)
        })
        .catch(() => {
          if (this.destroyed) return
          if (!this.state.coords) {
            this.state.message = 'phoneOff'
            this.render()
          } else if (reloadOnFail) {
            this.loadWeather(true, true)
          }
        })
        .then(() => {
          this.approxBusy = false
          if (!this.destroyed && (!this.flow || !this.flow.active())) this.stopSearch()
        })
      return true
    },

    applyApproxPosition(lat, lon, city) {
      if (this.destroyed || !validPoint(lat, lon)) return
      // A real GPS fix that came in while the request ran wins.
      const current = this.state.coords
      if (this.flow && this.flow.active() && current && current.approx !== true) return
      this.stopSearch()
      this.state.coords = { lat, lon, approx: true, city: city || '', at: Date.now() }
      saveCoords(lat, lon, true, city || '')
      this.state.message = ''
      this.updateLocationInfo()
      this.loadWeather(true, true)
    },

    // Today's text forecast: the same page the week rows open, with index 0.
    openText() {
      const forecast = this.state.forecast
      const today = forecast && forecast.days && forecast.days[0]
      if (!today) return
      push({ url: 'page/text', params: { index: 0 } })
    },

    openHours() {
      if (!this.state.forecast) return
      push({ url: 'page/hours' })
    },

    openAlerts() {
      push({ url: 'page/alerts' })
    },

    // A saved forecast under 30 minutes old is used again, unless `force` is set.
    loadWeather(force, keepApprox) {
      if (!force && isFresh(this.state.forecast, refreshMs(this.settings))) return
      if (this.state.busy) return

      const coords = this.state.coords
      if (!coords) {
        this.state.message = this.state.message === 'locating' ? 'locating' : this.noLocationMessage()
        this.render()
        // A tap on the source line asks for an approximate position at once.
        if (force && this.flow) this.flow.tap(false)
        return
      }
      // A source line tap refreshes an approximate position too. The location
      // flow keeps the GPS-active rule and stops a refresh loop.
      if (force && this.flow && this.flow.tap(keepApprox)) return

      this.state.busy = true
      this.state.message = ''
      this.render()

      this.request({ method: 'WEATHER_GET', params: { lat: coords.lat, lon: coords.lon } }, { timeout: 30000 })
        .then((reply) => {
          if (this.destroyed) return
          if (reply && reply.ok && reply.data) {
            const previous = this.state.forecast
            const stored = saveForecast(reply.data)
            savePlaceForecast(coords.lat, coords.lon, stored)
            // Vibrate when a warning appears that the last forecast did not have.
            // The severity and quiet-hour settings also apply here.
            const events = newAlertEventsAtLevel(previous, stored, this.settings.minSeverity)
            if (events.length && !inQuietHours(Date.now(), this.settings.quiet)) vibrate()
            this.state.forecast = stored
            // Outside the US the NWS has no grid (HTTP 404). That is not a
            // failure the user must see, so only other notes show a message.
            const note = reply.data.note || ''
            this.state.message = note && note.indexOf('404') < 0 ? 'nwsDown' : ''
          } else {
            this.state.message = 'weatherErr'
            saveLastError((reply && reply.error) || 'weather error')
          }
        })
        .catch(() => {
          if (this.destroyed) return
          this.state.message = 'phoneOff'
          saveLastError(`${t(this.settings.lang, 'phoneOff')}: no connection to the phone`)
        })
        .then(() => {
          this.state.busy = false
          if (!this.destroyed) this.render()
        })
    },

    render() {
      const lang = this.settings.lang
      const say = (key, vars) => t(lang, key, vars)
      const forecast = this.state.forecast
      const locating = `${say('locating')}${'.'.repeat(this.searchDots)}`
      if (!forecast) {
        ui.temp.setProperty(prop.TEXT, '--')
        const message = this.searching ? locating : this.state.message ? say(this.state.message) : say('noData')
        ui.cond.setProperty(prop.TEXT, message)
        setText(ui.hilo, '')
        setText(ui.wind, '')
        this.setLine('extra', ui.extra, '', NORMAL.extra.s)
        this.setLine('sun', ui.sun, '', NORMAL.sun.s)
        setText(ui.alert, '')
        setText(ui.rain, '')
        this.setSource(this.canUseApprox() ? shortForecast(say('useApprox'), 34) : '')
        return
      }

      const u = displayUnits(forecast, this.settings.units, this.settings.wind)
      const now = forecast.now || {}
      const today = (forecast.days && forecast.days[0]) || {}
      const busy = this.state.busy ? say('updating').trim() : ''
      const condMax = this.settings.big ? BIG_TEXT_MAX : MAIN_TEXT_MAX

      const coords = this.state.coords
      const approx = coords && coords.approx ? '~ ' : ''
      const place = coords && coords.approx && coords.city ? coords.city : forecast.locationLabel || ''
      ui.loc.setProperty(prop.TEXT, `${approx}${place}`)
      ui.temp.setProperty(prop.TEXT, `${degreeOf(u.tempOf(now.temp))}${u.temp}`)
      ui.cond.setProperty(prop.TEXT, shortForecast(conditionText(now.text || today.text || '', lang), condMax))
      ui.hilo.setProperty(prop.TEXT, highLow(today, u, say))
      ui.wind.setProperty(prop.TEXT, windOf(now, u, today, say))
      this.setLine('extra', ui.extra, feelsOf(now, u, say), NORMAL.extra.s)
      this.setLine('sun', ui.sun, sunOf(today, forecast.aqi, say), NORMAL.sun.s)
      const alert = alertOf(forecast)
      const rain = alert ? '' : nowcastText(forecast.nowcast, say)
      ui.alert.setProperty(prop.TEXT, alert)
      setText(ui.rain, rain)
      // The label says whether today's text exists, so the tap is clear. When the
      // forecast is old it shows the age instead of the time, for example
      // "NWS · 2 h old (text)". A problem message takes that place too.
      const hasText = Boolean(today.detail || today.nightDetail)
      const textMark = hasText ? say('textMark') : say('noTextMark')
      if (this.searching) {
        this.setSource(this.canUseApprox() ? shortForecast(say('useApprox'), 34) : locating)
      } else if (busy) {
        // Keep the transient status short, without the time and text mark.
        this.setSource([forecast.sourceLabel || '', busy].filter(Boolean).join(' '))
      } else {
        const now = Date.now()
        const age = ageText(forecast.savedAt, now, refreshMs(this.settings), say)
        const old = age && isStale(forecast.savedAt, now) ? ` (${say('oldData')})` : ''
        // When offline, keep the age of the last good forecast on the line.
        const status =
          this.state.message === 'phoneOff' && age
            ? ` - ${say('phoneOff')} · ${age}${old}`
            : this.state.message
              ? ` - ${say(this.state.message)}`
              : age
                ? ` · ${age}${old}`
                : clockOf(forecast.savedAt)
        this.setSource(`${forecast.sourceLabel || ''}${status}${textMark}`)
      }
    },

    // Keep the source line on one line. A long status or text mark in Large
    // text mode uses a slightly smaller size instead of clipping at the edge.
    // Measure only when the text or the text size setting changes, because
    // render runs often, for example on every GPS search step.
    setSource(text) {
      const preferred = this.settings.big ? BIG.source.s : NORMAL.source.s
      if (text === this.sourceText && preferred === this.sourcePreferred) return
      this.sourceText = text
      this.sourcePreferred = preferred
      ui.source.setProperty(prop.TEXT_SIZE, px(fitLineSize(text, preferred, BOX.w)))
      ui.source.setProperty(prop.TEXT, text)
    },

    // Fit one line of text to the box width. A long translation shrinks a
    // little instead of clipping at the sides. Measure only when the text or
    // the size setting changes, because render runs often.
    setLine(key, w, text, preferred) {
      if (!w) return
      if (!this.lineFits) this.lineFits = {}
      let fit = this.lineFits[key]
      if (!fit || fit.text !== text || fit.preferred !== preferred) {
        fit = this.lineFits[key] = { text, preferred, size: fitLineSize(text, preferred, BOX.w) }
      }
      w.setProperty(prop.TEXT_SIZE, px(fit.size))
      w.setProperty(prop.TEXT, text)
    },

    onDestroy() {
      this.destroyed = true
      if (this.permissionTimer) {
        clearTimeout(this.permissionTimer)
        this.permissionTimer = null
      }
      if (this.searchTimer) {
        clearInterval(this.searchTimer)
        this.searchTimer = null
      }
      if (this.autoTimer) {
        clearInterval(this.autoTimer)
        this.autoTimer = null
      }
      this.searching = false
      if (this.flow) {
        this.flow.stop()
        this.flow = null
      }
      if (!this.geo) return
      try {
        this.geo.offChange(this.onGeo)
        this.geo.stop()
      } catch (error) {
        // Sensor already stopped.
      }
      this.geo = null
    },
  })
)

function rect(box, top) {
  return { y: px(box.y) + top, h: px(box.h) }
}

// Largest text size (in design units) where `text` stays on one line.
function fitLineSize(text, preferred, width) {
  if (!text) return preferred
  for (let size = preferred; size > LINE_MIN_SIZE; size -= 1) {
    const layout = getTextLayout(text, { text_size: px(size), text_width: width, wrapped: 1 })
    if (!layout || layout.rows <= 1) return size
  }
  return LINE_MIN_SIZE
}

function setText(w, value) {
  if (w) w.setProperty(prop.TEXT, value)
}

function vibrate() {
  try {
    const vibrator = new Vibrator()
    vibrator.setMode({ mode: VIBRATOR_SCENE_SHORT_STRONG })
    vibrator.start()
  } catch (error) {
    // No vibration motor: the alert line on the screen is enough.
  }
}

function degreeOf(value) {
  return value === null || value === undefined ? '--' : `${value}°`
}

function highLow(day, u, say) {
  if (!day) return ''
  const parts = []
  if (day.hi !== null && day.hi !== undefined) parts.push(say('hi', { v: u.tempOf(day.hi) }))
  if (day.lo !== null && day.lo !== undefined) parts.push(say('lo', { v: u.tempOf(day.lo) }))
  if (day.pop !== null && day.pop !== undefined) parts.push(say('rainPct', { v: day.pop }))
  return parts.join('   ')
}

function windOf(now, u, today, say) {
  const speed = u.speedOf(now.windSpeed)
  if (speed === null) return ''
  const direction = now.windDir ? `${now.windDir} ` : ''
  const top = u.speedOf(today && today.windSpeed)
  const topText = top === null ? '' : `   ${say('maxWind', { v: top, u: u.wind })}`
  return `${direction}${speed} ${u.wind}${topText}`
}

// Normal layout only: feel temperature, humidity and dew point.
function feelsOf(now, u, say) {
  const parts = []
  const feels = u.tempOf(now.feels)
  if (feels !== null && feels !== now.temp) parts.push(say('feels', { v: feels }))
  if (now.humidity !== null && now.humidity !== undefined) parts.push(say('hum', { v: now.humidity }))
  const dew = u.tempOf(now.dewPoint)
  if (dew !== null) parts.push(say('dew', { v: dew }))
  return parts.join('   ')
}

// Normal layout only: sunrise, sunset, UV index and air quality, in one line.
function sunOf(day, aqi, say) {
  if (!day) return ''
  const parts = []
  if (day.sunrise) parts.push(say('rise', { v: day.sunrise }))
  if (day.sunset) parts.push(say('set', { v: day.sunset }))
  if (day.uv !== null && day.uv !== undefined) parts.push(say('uv', { v: day.uv }))
  if (aqi !== null && aqi !== undefined) parts.push(say('aqi', { v: aqi }))
  return parts.join(' ')
}

function alertOf(forecast) {
  const alerts = forecast.alerts || []
  const first = alerts[0]
  if (!first) return ''
  const more = alerts.length > 1 ? ` (+${alerts.length - 1})` : ''
  return `! ${first.event}${more}`
}

// Local clock time of the saved forecast, for example " 14:25".
function clockOf(stamp) {
  if (!stamp) return ''
  const at = new Date(stamp)
  if (isNaN(at.getTime())) return ''
  return ` ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
