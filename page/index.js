import { createWidget, widget, prop, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push } from '@zos/router'
import { Geolocation, Vibrator, VIBRATOR_SCENE_SHORT_STRONG } from '@zos/sensor'
import { BasePage } from '@zeppos/zml/base-page'
import { FRESH_MS, isFresh, loadCoords, loadForecast, saveCoords, saveForecast } from '../utils/cache'
import { shortForecast } from '../utils/text'
import { t } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings } from '../utils/settings'
import { ageText, newAlertEvents, nowcastText } from '../utils/format'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
  warn: 0xffb74d,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

// The condition line has 340 px. 22 characters at 25 px keeps
// "Scattered Snow Showers" whole. The large text layout uses 32 px, so it
// keeps fewer characters.
const MAIN_TEXT_MAX = 22
const BIG_TEXT_MAX = 17

// Wait this long for a GPS fix before the GPS status is checked.
const GPS_WAIT_MS = 30000
// While the sensor is still positioning, check again after this time. The
// approximate position is not used while GPS is active.
const GPS_RECHECK_MS = 30000
// An approximate position older than this is asked again on the next start.
const APPROX_MAX_AGE_MS = 6 * 60 * 60 * 1000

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
      this.approxTimer = null
      this.approxBusy = false
      this.gotGps = false
      this.destroyed = false
    },

    build() {
      const screen = getDeviceInfo()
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
      ui.hilo = createWidget(widget.TEXT, { ...BOX, ...rect(L.hilo, top), text_size: px(L.hilo.s), color: COLORS.accent, text: '' })
      ui.wind = createWidget(widget.TEXT, { ...BOX, ...rect(L.wind, top), text_size: px(L.wind.s), color: COLORS.grey, text: '' })
      ui.extra = L.extra
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.extra, top), text_size: px(L.extra.s), color: COLORS.grey, text: '' })
        : null
      ui.sun = L.sun
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.sun, top), text_size: px(L.sun.s), color: COLORS.accent, text: '' })
        : null
      ui.alert = createWidget(widget.TEXT, {
        ...BOX,
        ...rect(L.alert, top),
        text_size: px(L.alert.s),
        color: COLORS.warn,
        text_style: text_style.WRAP,
        text: '',
      })
      ui.rain = L.rain
        ? createWidget(widget.TEXT, { ...BOX, ...rect(L.rain, top), text_size: px(L.rain.s), color: COLORS.accent, text: '' })
        : null
      // A tap on the source line gets a new forecast.
      ui.source = createWidget(widget.TEXT, {
        ...BOX,
        ...rect(L.source, top),
        text_size: px(L.source.s),
        color: COLORS.grey,
        text: '',
        click_up: () => this.loadWeather(true),
      })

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

      this.render()
      // The week list and the unit setting are ready before the first GPS fix.
      this.startLocation()
      this.loadWeather(false)
    },

    // The watch follows the GPS unless the user picked a saved place.
    startLocation() {
      if (this.settings.place === 'pinned') return
      // After the wait, check the GPS status. An approximate position is used
      // only when GPS is unavailable or invalid.
      this.approxTimer = setTimeout(() => {
        this.approxTimer = null
        this.checkGps()
      }, GPS_WAIT_MS)
      try {
        this.geo = new Geolocation()
        this.onGeo = () => {
          const geo = this.geo
          if (!geo || geo.getStatus() !== 'A') return
          const lat = decimalOf(geo.getLatitude({ format: 'DD' }))
          const lon = decimalOf(geo.getLongitude({ format: 'DD' }))
          if (!isFinite(lat) || !isFinite(lon)) return

          this.gotGps = true
          this.stopApproxTimer()
          const prev = this.state.coords
          const moved = !prev || prev.approx || Math.abs(prev.lat - lat) > 0.02 || Math.abs(prev.lon - lon) > 0.02
          this.state.coords = { lat, lon, approx: false, at: Date.now() }
          if (moved) {
            saveCoords(lat, lon)
            this.loadWeather(true)
          }
        }
        this.geo.onChange(this.onGeo)
        this.geo.start()
      } catch (error) {
        this.geo = null
        // No usable GPS sensor: use the phone approximate position now.
        this.stopApproxTimer()
        this.requestApproxLocation()
      }
    },

    stopApproxTimer() {
      if (!this.approxTimer) return
      clearTimeout(this.approxTimer)
      this.approxTimer = null
    },

    // True while the Geolocation sensor is actively positioning.
    gpsActive() {
      if (!this.geo) return false
      try {
        return this.geo.getStatus() === 'A'
      } catch (error) {
        return false
      }
    },

    // After the wait: keep waiting while GPS is active. Fall back only when the
    // sensor is unavailable or the positioning status is invalid.
    checkGps() {
      if (this.destroyed || this.settings.place === 'pinned' || this.gotGps) return
      if (this.gpsActive()) {
        this.approxTimer = setTimeout(() => {
          this.approxTimer = null
          this.checkGps()
        }, GPS_RECHECK_MS)
        return
      }
      this.maybeApprox()
    },

    // Called when GPS is not active. Keep a real GPS fix, and keep a recent
    // approximate position. Otherwise ask the phone.
    maybeApprox() {
      if (this.destroyed || this.settings.place === 'pinned' || this.gotGps) return
      if (this.gpsActive()) return
      const coords = this.state.coords
      if (coords && !coords.approx) return
      if (coords && coords.approx && Date.now() - (coords.at || 0) < APPROX_MAX_AGE_MS) return
      this.requestApproxLocation()
    },

    // Ask the phone for an approximate position from its internet address.
    // Returns true when a request starts. `reloadOnFail` loads the forecast
    // with the saved position if the request fails.
    requestApproxLocation(reloadOnFail) {
      if (this.destroyed || this.approxBusy || this.settings.place === 'pinned') return false
      // Never use an approximate position while the GPS sensor is active.
      if (this.gpsActive()) return false
      this.approxBusy = true
      this.request({ method: 'LOCATION_APPROX' }, { timeout: 15000 })
        .then((reply) => {
          if (this.destroyed) return
          const data = reply && reply.ok && reply.data
          const lat = data ? Number(data.lat) : NaN
          const lon = data ? Number(data.lon) : NaN
          if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            if (!this.state.coords) {
              this.state.message = 'waitingGps'
              this.render()
            } else if (reloadOnFail) {
              this.loadWeather(true, true)
            }
            return
          }
          // A real GPS fix that came in while this request ran wins.
          const current = this.state.coords
          if (this.gotGps && current && !current.approx) return
          this.state.coords = { lat, lon, approx: true, at: Date.now() }
          saveCoords(lat, lon, true)
          this.state.message = ''
          this.loadWeather(true, true)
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
        })
      return true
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

    // A saved forecast under 30 minutes old is used again, unless `force` is set.
    loadWeather(force, keepApprox) {
      if (!force && isFresh(this.state.forecast)) return
      if (this.state.busy) return

      const coords = this.state.coords
      if (!coords) {
        this.state.message = this.state.message === 'locating' ? 'locating' : 'waitingGps'
        this.render()
        // A tap on the source line asks for an approximate position at once.
        if (force) this.requestApproxLocation()
        return
      }
      // A source line tap refreshes an approximate position too. Do not do this
      // while GPS is active, and do not loop after a fresh position is saved.
      if (force && !keepApprox && coords.approx && !this.gpsActive()) {
        this.requestApproxLocation(true)
        return
      }

      this.state.busy = true
      this.state.message = ''
      this.render()

      this.request({ method: 'WEATHER_GET', params: { lat: coords.lat, lon: coords.lon } }, { timeout: 30000 })
        .then((reply) => {
          if (reply && reply.ok && reply.data) {
            const previous = this.state.forecast
            const stored = saveForecast(reply.data)
            // Vibrate when a warning appears that the last forecast did not have.
            if (newAlertEvents(previous, stored).length) vibrate()
            this.state.forecast = stored
            // Outside the US the NWS has no grid (HTTP 404). That is not a
            // failure the user must see, so only other notes show a message.
            const note = reply.data.note || ''
            this.state.message = note && note.indexOf('404') < 0 ? 'nwsDown' : ''
          } else {
            this.state.message = 'weatherErr'
          }
        })
        .catch(() => {
          this.state.message = 'phoneOff'
        })
        .then(() => {
          this.state.busy = false
          this.render()
        })
    },

    render() {
      const lang = this.settings.lang
      const say = (key, vars) => t(lang, key, vars)
      const forecast = this.state.forecast
      if (!forecast) {
        ui.temp.setProperty(prop.TEXT, '--')
        ui.cond.setProperty(prop.TEXT, this.state.message ? say(this.state.message) : say('noData'))
        setText(ui.hilo, '')
        setText(ui.wind, '')
        setText(ui.extra, '')
        setText(ui.sun, '')
        setText(ui.alert, '')
        setText(ui.rain, '')
        ui.source.setProperty(prop.TEXT, '')
        return
      }

      const u = displayUnits(forecast, this.settings.units)
      const now = forecast.now || {}
      const today = (forecast.days && forecast.days[0]) || {}
      const busy = this.state.busy ? say('updating') : ''
      const condMax = this.settings.big ? BIG_TEXT_MAX : MAIN_TEXT_MAX

      const approx = this.state.coords && this.state.coords.approx ? '~ ' : ''
      ui.loc.setProperty(prop.TEXT, `${approx}${forecast.locationLabel || ''}`)
      ui.temp.setProperty(prop.TEXT, `${degreeOf(u.tempOf(now.temp))}${u.temp}`)
      ui.cond.setProperty(prop.TEXT, shortForecast(now.text || today.text || '', condMax))
      ui.hilo.setProperty(prop.TEXT, highLow(today, u, say))
      ui.wind.setProperty(prop.TEXT, windOf(now, u, today, say))
      setText(ui.extra, feelsOf(now, u, say))
      setText(ui.sun, sunOf(today, forecast.aqi, say))
      const alert = alertOf(forecast)
      const rain = alert ? '' : nowcastText(forecast.nowcast, say)
      ui.alert.setProperty(prop.TEXT, alert)
      setText(ui.rain, rain)
      // The label says whether today's text exists, so the tap is clear. When the
      // forecast is old it shows the age instead of the time, for example
      // "NWS · 2 h old (text)". A problem message takes that place too.
      const textMark = today.detail ? say('textMark') : say('noTextMark')
      const age = ageText(forecast.savedAt, Date.now(), FRESH_MS, say)
      const status = this.state.message ? ` - ${say(this.state.message)}` : age ? ` · ${age}` : clockOf(forecast.savedAt)
      ui.source.setProperty(prop.TEXT, `${forecast.sourceLabel || ''}${status}${busy}${textMark}`)
    },

    onDestroy() {
      this.destroyed = true
      this.stopApproxTimer()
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

// Decimal degrees from a number or from a DMS object that some firmware sends.
function decimalOf(value) {
  if (typeof value === 'number') return value
  if (!value || typeof value !== 'object') return NaN
  const dd = Number(value.degrees) + Number(value.minutes || 0) / 60 + Number(value.seconds || 0) / 3600
  if (!isFinite(dd)) return NaN
  return /^[SW]$/i.test(String(value.direction || '')) ? -dd : dd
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
  const first = forecast.alerts && forecast.alerts[0]
  return first ? `! ${first.event}` : ''
}

// Local clock time of the saved forecast, for example " 14:25".
function clockOf(stamp) {
  if (!stamp) return ''
  const at = new Date(stamp)
  if (isNaN(at.getTime())) return ''
  return ` ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
