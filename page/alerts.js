import { createWidget, widget, prop, align, text_style, getTextLayout, deleteWidget } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadForecast } from '../utils/cache'
import { t, weekdayName } from '../utils/i18n'
import { loadSettings } from '../utils/settings'
import { paginateSections } from '../utils/layout'
import { severityText } from '../utils/conditions'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

// All active NWS warnings: event, severity, time, area, full text and
// instructions. Long text uses pages with Next, as on the NWS text page.
Page({
  onInit() {
    this.settings = loadSettings()
    const forecast = loadForecast()
    this.alerts = forecast && Array.isArray(forecast.alerts) ? forecast.alerts : []
  },

  build() {
    const screen = getDeviceInfo()
    const width = screen.width
    const height = screen.height
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg })

    const margin = Math.round(width * 0.117)
    const contentW = width - margin * 2
    const box = { x: margin, y: Math.round(height * 0.208), w: contentW, h: Math.round(height * 0.6) }
    const round = width === height
    const buttonH = Math.round(height * (round ? 0.0833 : 0.096))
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
      text_size: Math.round(width * 0.054),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('alertsTitle'),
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

    const alerts = this.alerts
    if (!alerts.length) {
      createWidget(widget.TEXT, {
        ...box,
        color: COLORS.grey,
        text_size: Math.round(width * 0.042),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text_style: text_style.WRAP,
        text: say('alertsNone'),
      })
      const buttonW = Math.round(width * 0.292)
      showBack(Math.round((width - buttonW) / 2), buttonW)
      return
    }

    const sections = alerts.map((alert) => warningSection(alert, lang, say))
    const heightOf = (size, text) => {
      const layout = getTextLayout(text, { text_size: size, text_width: box.w, wrapped: 1 })
      return layout && layout.height ? layout.height : 0
    }
    const size = Math.round(width * (this.settings.big ? 0.043 : 0.0375))
    const lineHeight = Math.max(1, heightOf(size, 'X'))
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
        const y = box.y + block.y
        const style = {
          x: box.x,
          y,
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
        if (block.type === 'label') bodyWidgets.push(createWidget(widget.TEXT, { ...style, x: box.x + 1 }))
      })
      subtitle.setProperty(prop.TEXT, pages.length > 1 ? say('alertPage', { n: page + 1, m: pages.length }) : '')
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

function warningSection(alert, lang, say) {
  const severity = severityText(alert && alert.severity, lang)
  const label = [alert && alert.event ? alert.event : say('alertsTitle'), severity].filter(Boolean).join(' · ')
  const lines = []
  const from = (alert && (alert.sent || alert.onset)) || ''
  if (from) lines.push(say('alertFrom', { t: timeLabel(from, lang) }))
  if (alert && alert.expires) lines.push(say('alertUntil', { t: timeLabel(alert.expires, lang) }))
  if (alert && alert.area) lines.push(say('alertArea', { a: alert.area }))
  const text = (alert && (alert.description || alert.headline)) || ''
  if (text) lines.push(text)
  if (alert && alert.instruction) lines.push(`${say('alertWhatToDo')}: ${alert.instruction}`)
  return { label, text: lines.join(' ') }
}

function timeLabel(stamp, lang) {
  const text = String(stamp || '')
  if (!text) return ''
  const value = new Date(text)
  if (isNaN(value.getTime())) return text
  const pad = (n) => String(n).padStart(2, '0')
  const date = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  const day = weekdayName(date, lang)
  const clock = `${pad(value.getHours())}:${pad(value.getMinutes())}`
  return [day, clock].filter(Boolean).join(' ')
}
