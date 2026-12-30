// Shared UI for the home-screen widget and the shortcut card. Both widgets show
// the saved forecast at a glance: place, temperature, condition, high and low,
// today's rain chance and amount, the next few hours, the next rain chance,
// and the source time. The user can pick a saved place and the page that opens
// on a tap.
import { createWidget, widget, prop, align } from '@zos/ui'
import { getPackageInfo } from '@zos/app'
import { launchApp, push } from '@zos/router'
import { loadCoords, loadForecast, loadPlaceForecast, loadPlaces } from './cache'
import { loadSettings, refreshMs } from './settings'
import { refreshStore } from './store'
import { t } from './i18n'
import { displayUnits } from './units'
import { conditionText } from './conditions'
import { ageText, isStale, nextRainChance } from './format'
import { shortForecast } from './text'
import { upcomingHours, widgetLayout, widgetTapUrl } from './widget'
import { themeColors } from './theme'

export function buildWidgetView(ui, screen, cardHeight, launch = false) {
  const width = screen.width
  const height = screen.height
  const cardH = Number(cardHeight) > 0 ? Number(cardHeight) : height
  refreshStore()
  const settings = loadSettings()
  const colors = themeColors(settings)
  const layout = widgetLayout(width, height, cardH)
  const tap = () => {
    const url = widgetTapUrl(loadSettings().widgetTap)
    try {
      if (launch) {
        // A shortcut card runs outside the app page stack, so open the app by ID.
        const { appId } = getPackageInfo()
        launchApp({ appId, url })
      } else {
        push({ url })
      }
    } catch (error) {
      try {
        push({ url })
      } catch (fallbackError) {
        // The router is not available in some preview modes.
      }
    }
  }
  const tapProps = launch ? {} : { click_up: tap }
  createWidget(widget.FILL_RECT, {
    x: 0,
    y: 0,
    w: width,
    h: cardH,
    color: colors.bg,
    ...tapProps,
  })

  const box = {
    x: layout.box.x,
    w: layout.box.w,
    align_h: align.CENTER_H,
    align_v: align.CENTER_V,
  }
  const text = (key, color) => {
    const row = layout.rows[key]
    ui[key] = createWidget(widget.TEXT, {
      ...box,
      y: row.y,
      h: row.h,
      text_size: row.size,
      color,
      text: '',
      ...tapProps,
    })
  }
  // Each text box is taller than its font so large letters do not clip.
  text('place', colors.grey)
  text('temp', colors.white)
  text('cond', colors.white)
  text('hilo', colors.accent)
  text('rain', colors.accent)
  text('hours', colors.white)
  text('next', colors.grey)
  text('source', colors.grey)
  if (launch) {
    // The card engine sends click events to button widgets only. A transparent
    // button over the card catches taps on the text lines too.
    createWidget(widget.BUTTON, {
      x: 0,
      y: 0,
      w: width,
      h: cardH,
      normal_src: 'transparent.png',
      press_src: 'transparent.png',
      text: '',
      text_size: 1,
      click_func: tap,
    })
  }
  paintWidgetView(ui)
}

export function paintWidgetView(ui) {
  refreshStore()
  const settings = loadSettings()
  const lang = settings.lang
  const say = (key, vars) => t(lang, key, vars)
  let forecast = loadForecast()
  let coords = loadCoords()
  // A saved place selected for the widget uses its own last forecast.
  const places = loadPlaces()
  const index = Number(settings.widgetPlace)
  if (index >= 0 && places[index]) {
    const place = places[index]
    const saved = loadPlaceForecast(place.lat, place.lon)
    if (saved) {
      forecast = saved
      coords = { lat: place.lat, lon: place.lon, approx: false, city: place.label || '' }
    }
  }
  if (!forecast) {
    ui.place.setProperty(prop.TEXT, 'Weather 7d')
    ui.temp.setProperty(prop.TEXT, '--')
    ui.cond.setProperty(prop.TEXT, shortForecast(say('noData'), 24))
    ui.hilo.setProperty(prop.TEXT, '')
    ui.rain.setProperty(prop.TEXT, '')
    ui.hours.setProperty(prop.TEXT, '')
    ui.next.setProperty(prop.TEXT, '')
    ui.source.setProperty(prop.TEXT, '')
    return
  }
  const u = displayUnits(forecast, settings.units, settings.wind)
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

  ui.hours.setProperty(
    prop.TEXT,
    shortForecast(upcomingHours(forecast.hours, u.tempOf, u.temp, 3), 32),
  )

  const next = nextRainChance(forecast.hours)
  ui.next.setProperty(
    prop.TEXT,
    shortForecast(next ? say('widgetNextRain', { v: next.chance, t: next.time || '--' }) : say('widgetNoRain'), 28),
  )

  const age = ageText(forecast.savedAt, Date.now(), refreshMs(settings), say)
  const old = age && isStale(forecast.savedAt, Date.now()) ? ` (${say('oldData')})` : ''
  const status = age ? ` · ${age}${old}` : savedClock(forecast.savedAt)
  ui.source.setProperty(prop.TEXT, shortForecast(`${forecast.sourceLabel || ''}${status}`, 30))
}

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
