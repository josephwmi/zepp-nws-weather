import { createWidget, widget, prop, align, text_style, getTextLayout } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadForecast } from '../utils/cache'
import { t, monthName, weekdayName } from '../utils/i18n'
import { loadSettings } from '../utils/settings'
import { paginate } from '../utils/layout'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

// Body text sizes as a share of the screen width, largest first. The page
// uses the first size that shows the whole text on one page.
const SIZES = [0.042, 0.0375, 0.033]
const SIZES_BIG = [0.048, 0.043, 0.038]

Page({
  state: { day: null },

  // `params` is the JSON string given to push({ url: 'page/text', params: { index } }).
  onInit(params) {
    let index = 0
    try {
      const value = params ? JSON.parse(params) : null
      if (value && typeof value.index === 'number') index = value.index
    } catch (error) {
      index = 0
    }
    this.settings = loadSettings()
    const forecast = loadForecast()
    const days = forecast && Array.isArray(forecast.days) ? forecast.days : []
    this.state.day = days[index] || null
  },

  build() {
    const screen = getDeviceInfo()
    const width = screen.width
    const height = screen.height
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg })

    // Every size below comes from the real screen, in device pixels. The same page
    // fits a 480 px round watch and a 390 px square watch.
    const margin = Math.round(width * 0.117)
    const contentW = width - margin * 2
    const buttonH = Math.round(height * 0.096)

    const day = this.state.day
    const detail = day && day.detail ? day.detail : ''
    const body = detail || fallbackOf(day, say)

    createWidget(widget.TEXT, {
      x: margin,
      y: Math.round(height * 0.054),
      w: contentW,
      h: Math.round(height * 0.07),
      color: COLORS.white,
      text_size: Math.round(width * 0.054),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: day ? titleOf(day, lang) : say('textDayTitle'),
    })
    const subtitle = createWidget(widget.TEXT, {
      x: margin,
      y: Math.round(height * 0.125),
      w: contentW,
      h: Math.round(height * 0.046),
      color: COLORS.grey,
      text_size: Math.round(width * 0.0375),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: detail ? say('textTitle') : say('textNone'),
    })

    // The watch wraps the text itself. Use the largest size that shows it on one
    // page. If even the smallest size is too long, the text goes on more pages
    // with a Next button, so no word is cut.
    const box = { x: margin, y: Math.round(height * 0.208), w: contentW, h: Math.round(height * 0.6) }
    const sizes = (this.settings.big ? SIZES_BIG : SIZES).map((share) => Math.round(width * share))
    const heightOf = (size, text) => {
      const layout = getTextLayout(text, { text_size: size, text_width: box.w, wrapped: 1 })
      return layout && layout.height ? layout.height : 0
    }
    const onePage = sizes.find((size) => {
      const h = heightOf(size, body)
      return !h || h <= box.h
    })
    const size = onePage || sizes[sizes.length - 1]
    const pages = onePage ? [body] : paginate(body, (text) => heightOf(size, text), box.h)

    const textWidget = createWidget(widget.TEXT, {
      ...box,
      color: detail ? COLORS.white : COLORS.grey,
      text_size: size,
      align_h: align.LEFT,
      align_v: align.TOP,
      text_style: text_style.WRAP,
      text: pages[0],
    })

    const buttonY = Math.round(height * 0.8625)
    const buttonText = Math.round(width * 0.0458)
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

    if (pages.length <= 1) {
      const buttonW = Math.round(width * 0.292)
      showBack(Math.round((width - buttonW) / 2), buttonW)
      return
    }

    const gap = Math.round(width * 0.04)
    const halfW = Math.round((contentW - gap) / 2)
    let page = 0
    const nextButton = createWidget(widget.BUTTON, {
      x: margin + halfW + gap,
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
    showBack(margin, halfW)

    const paint = () => {
      textWidget.setProperty(prop.TEXT, pages[page])
      subtitle.setProperty(prop.TEXT, say('textPage', { n: page + 1, m: pages.length }))
      nextButton.setProperty(prop.TEXT, page < pages.length - 1 ? say('next') : say('done'))
    }
    paint()
  },
})

function titleOf(day, lang) {
  const parts = String(day.date || '').split('-')
  const label = weekdayName(day.date, lang) || day.label || ''
  if (parts.length === 3) {
    const month = monthName(parts[1], lang)
    if (month) return `${label} ${Number(parts[2])} ${month}`.trim()
  }
  return label
}

function fallbackOf(day, say) {
  const text = day && day.text ? day.text : ''
  return text ? say('textFallback', { text }) : say('textFallbackNone')
}
