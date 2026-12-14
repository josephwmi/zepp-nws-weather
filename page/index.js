import { createWidget, widget, prop, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push } from '@zos/router'
import { Geolocation } from '@zos/sensor'
import { BasePage } from '@zeppos/zml/base-page'
import { isFresh, loadCoords, loadForecast, saveCoords, saveForecast } from '../utils/cache'
import { shortForecast } from '../utils/text'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
  warn: 0xffb74d,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

// The condition line has 340 px at 25 px. 22 characters keeps
// "Scattered Snow Showers" whole and fills 271 px of that box.
const MAIN_TEXT_MAX = 22

const BOX = {
  x: px(70),
  w: px(340),
  align_h: align.CENTER_H,
  align_v: align.CENTER_V,
}

const ui = {}

Page(
  BasePage({
    state: { forecast: null, coords: null, message: '', busy: false },

    onInit() {
      this.state.coords = loadCoords()
      this.state.forecast = loadForecast()
      this.state.message = this.state.forecast ? '' : 'Locating'
      this.geo = null
      this.onGeo = null
    },

    build() {
      const screen = getDeviceInfo()
      createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

      ui.loc = createWidget(widget.TEXT, { ...BOX, y: px(42), h: px(26), text_size: px(23), color: COLORS.grey, text: '' })
      ui.temp = createWidget(widget.TEXT, { ...BOX, y: px(70), h: px(88), text_size: px(68), color: COLORS.white, text: '--' })
      // A tap on the condition name opens today's NWS text forecast.
      ui.cond = createWidget(widget.TEXT, {
        ...BOX,
        y: px(160),
        h: px(30),
        text_size: px(25),
        color: COLORS.white,
        text: '',
        click_func: () => this.openText(),
      })
      ui.hilo = createWidget(widget.TEXT, { ...BOX, y: px(192), h: px(26), text_size: px(23), color: COLORS.accent, text: '' })
      ui.wind = createWidget(widget.TEXT, { ...BOX, y: px(220), h: px(24), text_size: px(21), color: COLORS.grey, text: '' })
      ui.extra = createWidget(widget.TEXT, { ...BOX, y: px(246), h: px(24), text_size: px(21), color: COLORS.grey, text: '' })
      ui.sun = createWidget(widget.TEXT, { ...BOX, y: px(272), h: px(24), text_size: px(21), color: COLORS.accent, text: '' })
      ui.alert = createWidget(widget.TEXT, {
        ...BOX,
        y: px(298),
        h: px(50),
        text_size: px(20),
        color: COLORS.warn,
        text_style: text_style.WRAP,
        text: '',
      })
      ui.source = createWidget(widget.TEXT, { ...BOX, y: px(350), h: px(22), text_size: px(18), color: COLORS.grey, text: '' })

      createWidget(widget.BUTTON, {
        x: px(120),
        y: px(378),
        w: px(240),
        h: px(52),
        radius: px(26),
        normal_color: COLORS.button,
        press_color: COLORS.buttonPress,
        color: COLORS.white,
        text_size: px(23),
        text: '7 days',
        click_func: () => push({ url: 'page/days' }),
        longpress_func: () => this.loadWeather(true),
      })

      this.render()
      this.startLocation()
      this.loadWeather(false)
    },

    startLocation() {
      try {
        this.geo = new Geolocation()
        this.onGeo = () => {
          const geo = this.geo
          if (!geo || geo.getStatus() !== 'A') return
          const lat = geo.getLatitude({ format: 'DD' })
          const lon = geo.getLongitude({ format: 'DD' })
          if (typeof lat !== 'number' || typeof lon !== 'number') return
          if (!isFinite(lat) || !isFinite(lon)) return

          const prev = this.state.coords
          const moved = !prev || Math.abs(prev.lat - lat) > 0.02 || Math.abs(prev.lon - lon) > 0.02
          this.state.coords = { lat, lon }
          if (moved) {
            saveCoords(lat, lon)
            this.loadWeather(true)
          }
        }
        this.geo.onChange(this.onGeo)
        this.geo.start()
      } catch (error) {
        this.geo = null
      }
    },

    // Today's text forecast: the same page the week rows open, with index 0.
    openText() {
      const forecast = this.state.forecast
      const today = forecast && forecast.days && forecast.days[0]
      if (!today) return
      push({ url: 'page/text', params: { index: 0 } })
    },

    // A saved forecast under 30 minutes old is used again, unless `force` is set.
    loadWeather(force) {
      if (!force && isFresh(this.state.forecast)) return
      if (this.state.busy) return

      const coords = this.state.coords
      if (!coords) {
        this.state.message = 'Waiting for GPS'
        this.render()
        return
      }

      this.state.busy = true
      this.state.message = ''
      this.render()

      this.request({ method: 'WEATHER_GET', params: { lat: coords.lat, lon: coords.lon } }, { timeout: 30000 })
        .then((reply) => {
          if (reply && reply.ok && reply.data) {
            this.state.forecast = saveForecast(reply.data)
            this.state.message = reply.data.note ? 'NWS down' : ''
          } else {
            this.state.message = (reply && reply.error) || 'Weather error'
          }
        })
        .catch(() => {
          this.state.message = 'Phone not connected'
        })
        .then(() => {
          this.state.busy = false
          this.render()
        })
    },

    render() {
      const forecast = this.state.forecast
      if (!forecast) {
        ui.temp.setProperty(prop.TEXT, '--')
        ui.cond.setProperty(prop.TEXT, this.state.message || 'No data')
        ui.hilo.setProperty(prop.TEXT, '')
        ui.wind.setProperty(prop.TEXT, '')
        ui.extra.setProperty(prop.TEXT, '')
        ui.sun.setProperty(prop.TEXT, '')
        ui.alert.setProperty(prop.TEXT, '')
        ui.source.setProperty(prop.TEXT, '')
        return
      }

      const unit = forecast.unit || { temp: 'F', wind: 'mph' }
      const now = forecast.now || {}
      const today = (forecast.days && forecast.days[0]) || {}
      const busy = this.state.busy ? ' updating' : ''

      ui.loc.setProperty(prop.TEXT, forecast.locationLabel || '')
      ui.temp.setProperty(prop.TEXT, `${valueOr(now.temp, '--')}°${unit.temp}`)
      ui.cond.setProperty(prop.TEXT, shortForecast(now.text || today.text || '', MAIN_TEXT_MAX))
      ui.hilo.setProperty(prop.TEXT, highLow(today))
      ui.wind.setProperty(prop.TEXT, windOf(now, unit, today))
      ui.extra.setProperty(prop.TEXT, feelsOf(now))
      ui.sun.setProperty(prop.TEXT, sunOf(today))
      ui.alert.setProperty(prop.TEXT, alertOf(forecast))
      // The label says whether today's text exists, so the tap is clear.
      const textMark = today.detail ? ' (text)' : ' (no text)'
      ui.source.setProperty(prop.TEXT, `${forecast.sourceLabel || ''}${clockOf(forecast.savedAt)}${busy}${this.state.message ? ' - ' + this.state.message : ''}${textMark}`)
    },

    onDestroy() {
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

function valueOr(value, fallback) {
  return value === null || value === undefined ? fallback : String(value)
}

function highLow(day) {
  if (!day) return ''
  const parts = []
  if (day.hi !== null && day.hi !== undefined) parts.push(`H ${day.hi}°`)
  if (day.lo !== null && day.lo !== undefined) parts.push(`L ${day.lo}°`)
  if (day.pop !== null && day.pop !== undefined) parts.push(`${day.pop}% rain`)
  return parts.join('   ')
}

function windOf(now, unit, today) {
  if (now.windSpeed === null || now.windSpeed === undefined) return ''
  const direction = now.windDir ? `${now.windDir} ` : ''
  const top = today && today.windSpeed
  const topText = top === null || top === undefined ? '' : `   max ${top} ${unit.wind}`
  return `${direction}${now.windSpeed} ${unit.wind}${topText}`
}

function sunOf(day) {
  if (!day) return ''
  const parts = []
  if (day.sunrise) parts.push(`Rise ${day.sunrise}`)
  if (day.sunset) parts.push(`Set ${day.sunset}`)
  if (day.uv !== null && day.uv !== undefined) parts.push(`UV ${day.uv}`)
  return parts.join('  ')
}

function feelsOf(now) {
  const parts = []
  if (now.feels !== null && now.feels !== undefined && now.feels !== now.temp) parts.push(`Feels ${now.feels}°`)
  if (now.humidity !== null && now.humidity !== undefined) parts.push(`${now.humidity}% hum`)
  return parts.join('   ')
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
