import { createWidget, widget, prop, align, text_style, getTextLayout, deleteWidget } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadCoords, loadForecast } from '../utils/cache'
import { t } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings } from '../utils/settings'
import { paginateSections } from '../utils/layout'
import { conditionText } from '../utils/conditions'
import { dayLengthText, moonPhaseKey, nowcastSlots, nowcastText } from '../utils/format'
import { themeColors } from '../utils/theme'

// All weather data on one page. Large text mode opens this page from the main
// page, so no value is hidden when the letters are bigger.
Page({
  onInit() {
    this.settings = loadSettings()
    this.forecast = loadForecast()
    this.coords = loadCoords()
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const width = screen.width
    const height = screen.height
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg })

    const margin = Math.round(width * 0.117)
    const contentW = width - margin * 2
    const box = { x: margin, y: Math.round(height * 0.208), w: contentW, h: Math.round(height * 0.6) }
    const round = width === height
    const buttonH = Math.max(44, Math.round(height * (round ? 0.0833 : 0.096)))
    const buttonY = Math.round(height * 0.8625)
    const buttonText = Math.round(width * (round ? 0.0417 : 0.0458))
    const gap = Math.round(width * (round ? 0.025 : 0.04))
    const halfW = round ? Math.round(width * 0.1917) : Math.round((contentW - gap) / 2)
    const sideX = round ? Math.round((width - halfW * 2 - gap) / 2) : margin

    const titleStyle = {
      x: margin,
      y: Math.round(height * 0.054),
      w: contentW,
      h: Math.round(height * 0.07),
      color: COLORS.white,
      text_size: Math.round(width * 0.05),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('moreHeading'),
    }
    createWidget(widget.TEXT, titleStyle)
    createWidget(widget.TEXT, { ...titleStyle, x: titleStyle.x + 1 })

    const subtitle = createWidget(widget.TEXT, {
      x: margin,
      y: Math.round(height * 0.125),
      w: contentW,
      h: Math.round(height * 0.046),
      color: COLORS.grey,
      text_size: Math.round(width * 0.0375),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: '',
    })

    const showBack = (x, w) =>
      createWidget(widget.BUTTON, {
        x,
        y: buttonY,
        w,
        h: buttonH,
        radius: Math.round(buttonH / 2),
        normal_color: COLORS.button,
        press_color: COLORS.buttonPress,
        color: COLORS.white,
        text_size: buttonText,
        text: say('back'),
        click_func: () => back(),
      })
    const rows = dataRows(this.forecast, this.coords, this.settings, say, lang)
    if (!rows.length) {
      createWidget(widget.TEXT, {
        ...box,
        color: COLORS.grey,
        text_size: Math.round(width * 0.042),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text_style: text_style.WRAP,
        text: say('noData'),
      })
      const buttonW = Math.round(width * 0.292)
      showBack(Math.round((width - buttonW) / 2), buttonW)
      return
    }

    const heightOf = (size, text) => {
      const layout = getTextLayout(text, { text_size: size, text_width: box.w, wrapped: 1 })
      return layout && layout.height ? layout.height : 0
    }
    const size = Math.round(width * (this.settings.big ? 0.052 : 0.045))
    const lineHeight = Math.max(1, heightOf(size, 'X'))
    const sections = rows.map((item) => ({ label: '', text: item }))
    const pages = paginateSections(sections, box.h, (text) => heightOf(size, text), lineHeight)

    let page = 0
    let bodyWidgets = []
    let nextButton = null
    const clearBody = () => {
      bodyWidgets.forEach((item) => deleteWidget(item))
      bodyWidgets = []
    }
    const paint = () => {
      clearBody()
      pages[page].blocks.forEach((block) => {
        const style = {
          x: box.x,
          y: box.y + block.y,
          w: box.w,
          h: block.height,
          color: COLORS.white,
          text_size: size,
          align_h: align.LEFT,
          align_v: align.TOP,
          text_style: text_style.WRAP,
          text: block.text,
        }
        bodyWidgets.push(createWidget(widget.TEXT, style))
      })
      subtitle.setProperty(prop.TEXT, pages.length > 1 ? `${page + 1}/${pages.length}` : '')
      if (nextButton) nextButton.setProperty(prop.TEXT, page < pages.length - 1 ? say('next') : say('done'))
    }

    if (pages.length <= 1) {
      const buttonW = Math.round(width * 0.292)
      showBack(Math.round((width - buttonW) / 2), buttonW)
    } else {
      showBack(sideX, halfW)
      nextButton = createWidget(widget.BUTTON, {
        x: sideX + halfW + gap,
        y: buttonY,
        w: halfW,
        h: buttonH,
        radius: Math.round(buttonH / 2),
        normal_color: COLORS.button,
        press_color: COLORS.buttonPress,
        color: COLORS.white,
        text_size: buttonText,
        text: say('next'),
        click_func: () => {
          if (page < pages.length - 1) {
            page += 1
            paint()
          } else {
            back()
          }
        },
      })
    }
    paint()
  },
})

/** One line for each value. Values stay in the provider units until here. */
function dataRows(forecast, coords, settings, say, lang) {
  if (!forecast) return []
  const rows = []
  const u = displayUnits(forecast, settings.units, settings.wind)
  const now = forecast.now || {}
  const today = (forecast.days && forecast.days[0]) || {}
  const line = (labelKey, value) => {
    if (!value) return
    rows.push(`${say(labelKey)}: ${value}`)
  }

  const condition = conditionText(now.text || today.text || '', lang)
  line('conditionLabel', condition)

  const highLow = []
  if (today.hi !== null && today.hi !== undefined) highLow.push(say('hi', { v: u.tempOf(today.hi) }))
  if (today.lo !== null && today.lo !== undefined) highLow.push(say('lo', { v: u.tempOf(today.lo) }))
  line('highLowLabel', highLow.join('   '))

  const wind = []
  const speed = u.speedOf(now.windSpeed)
  if (speed !== null) wind.push(`${now.windDir ? `${now.windDir} ` : ''}${speed} ${u.wind}`)
  const top = u.speedOf(today.windSpeed)
  if (top !== null) wind.push(say('maxWind', { v: top, u: u.wind }))
  line('windLabel', wind.join('   '))

  const rain = []
  if (today.pop !== null && today.pop !== undefined) rain.push(say('rainPct', { v: today.pop }))
  const amount = u.rainText(today.rain)
  if (amount) rain.push(amount)
  line('rainLabel', rain.join(' · '))

  const feels = u.tempOf(now.feels)
  if (feels !== null) line('feelsLabel', `${feels}°${u.temp}`)
  if (now.humidity !== null && now.humidity !== undefined) line('humidityLabel', `${now.humidity}%`)
  const dew = u.tempOf(now.dewPoint)
  if (dew !== null) line('dewLabel', `${dew}°${u.temp}`)
  if (today.sunrise) line('sunriseLabel', today.sunrise)
  if (today.sunset) line('sunsetLabel', today.sunset)
  const dayLen = dayLengthText(today.sunrise, today.sunset, say)
  if (dayLen) line('dayLengthLabel', dayLen)
  const moonKey = moonPhaseKey(today.date || Date.now())
  if (moonKey) line('moonLabel', say(moonKey))
  if (today.uv !== null && today.uv !== undefined) line('uvLabel', String(today.uv))
  if (forecast.aqi !== null && forecast.aqi !== undefined) line('airLabel', say('aqi', { v: forecast.aqi }))
  const rainNow = nowcastText(forecast.nowcast, say)
  const slots = nowcastSlots(forecast.nowcast, u.rainText, '0')
  if (slots) {
    line('nextHourLabel', `${rainNow ? rainNow + ' · ' : ''}15 min: ${slots}`)
  } else {
    line('nextHourLabel', rainNow)
  }

  // The place line shows the approximate mark, the same as the main page.
  if (coords && coords.approx) {
    const place = coords.city || forecast.locationLabel || ''
    if (place) rows.unshift(`~ ${place}`)
  }
  return rows
}
