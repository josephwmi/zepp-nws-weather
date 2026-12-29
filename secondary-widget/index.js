// Home-screen widget: swipe left from the watchface. It shows the saved
// forecast at a glance: place, temperature, condition, high and low, today's
// rain chance and amount, the next rain chance, and the source time.
import { createWidget, widget, prop, align } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { push } from '@zos/router'
import { FRESH_MS, loadCoords, loadForecast } from '../utils/cache'
import { loadSettings } from '../utils/settings'
import { refreshStore } from '../utils/store'
import { t } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { conditionText } from '../utils/conditions'
import { ageText, nextRainChance } from '../utils/format'
import { shortForecast } from '../utils/text'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
}

const ui = {}

SecondaryWidget({
  build() {
    const screen = getDeviceInfo()
    const width = screen.width
    const height = screen.height
    const tap = () => {
      try {
        push({ url: 'page/index' })
      } catch (error) {
        // The router is not available in some preview modes.
      }
    }
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg, click_up: tap })

    const box = {
      x: Math.round(width * 0.13),
      w: Math.round(width * 0.74),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
    }
    const text = (key, y, h, size, color) => {
      ui[key] = createWidget(widget.TEXT, {
        ...box,
        y: Math.round(height * y),
        h: Math.round(height * h),
        text_size: Math.round(width * size),
        color,
        text: '',
        click_up: tap,
      })
    }
    // Each text box is taller than its font so large letters do not clip.
    text('place', 0.08, 0.075, 0.048, COLORS.grey)
    text('temp', 0.155, 0.19, 0.17, COLORS.white)
    text('cond', 0.35, 0.085, 0.058, COLORS.white)
    text('hilo', 0.435, 0.065, 0.05, COLORS.accent)
    text('rain', 0.505, 0.07, 0.05, COLORS.accent)
    text('next', 0.58, 0.065, 0.047, COLORS.grey)
    text('source', 0.67, 0.055, 0.04, COLORS.grey)
    this.paint()
  },

  onResume() {
    this.paint()
  },

  paint() {
    refreshStore()
    const settings = loadSettings()
    const lang = settings.lang
    const say = (key, vars) => t(lang, key, vars)
    const forecast = loadForecast()
    const coords = loadCoords()
    if (!forecast) {
      ui.place.setProperty(prop.TEXT, 'Weather 7d')
      ui.temp.setProperty(prop.TEXT, '--')
      ui.cond.setProperty(prop.TEXT, shortForecast(say('noData'), 24))
      ui.hilo.setProperty(prop.TEXT, '')
      ui.rain.setProperty(prop.TEXT, '')
      ui.next.setProperty(prop.TEXT, '')
      ui.source.setProperty(prop.TEXT, '')
      return
    }
    const u = displayUnits(forecast, settings.units)
    const now = forecast.now || {}
    const today = (forecast.days && forecast.days[0]) || {}
    const approx = coords && coords.approx ? '~ ' : ''
    const place = coords && coords.approx && coords.city ? coords.city : forecast.locationLabel || ''
    ui.place.setProperty(prop.TEXT, shortForecast(`${approx}${place}`, 26))
    ui.temp.setProperty(prop.TEXT, `${degreeOf(u.tempOf(now.temp))}${u.temp}`)
    ui.cond.setProperty(prop.TEXT, shortForecast(conditionText(now.text || today.text || '', lang), 24))

    const highLow = []
    if (today.hi !== null && today.hi !== undefined) highLow.push(say('hi', { v: u.tempOf(today.hi) }))
    if (today.lo !== null && today.lo !== undefined) highLow.push(say('lo', { v: u.tempOf(today.lo) }))
    ui.hilo.setProperty(prop.TEXT, highLow.join('   '))

    const rain = []
    if (today.pop !== null && today.pop !== undefined) rain.push(say('rainPctShort', { v: today.pop }))
    const amount = u.rainText(today.rain)
    if (amount) rain.push(amount)
    ui.rain.setProperty(prop.TEXT, rain.length ? shortForecast(`${say('rainLabel')}: ${rain.join(' · ')}`, 28) : '')

    const next = nextRainChance(forecast.hours)
    ui.next.setProperty(
      prop.TEXT,
      shortForecast(next ? say('widgetNextRain', { v: next.chance, t: next.time || '--' }) : say('widgetNoRain'), 28),
    )

    const age = ageText(forecast.savedAt, Date.now(), FRESH_MS, say)
    const status = age ? ` · ${age}` : savedClock(forecast.savedAt)
    ui.source.setProperty(prop.TEXT, shortForecast(`${forecast.sourceLabel || ''}${status}`, 30))
  },
})

function degreeOf(value) {
  return value === null || value === undefined ? '--' : `${value}°`
}

function savedClock(stamp) {
  if (!stamp) return ''
  const at = new Date(stamp)
  if (isNaN(at.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return ` · ${pad(at.getHours())}:${pad(at.getMinutes())}`
}
