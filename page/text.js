import { createWidget, widget, align, text_style, getTextLayout } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadForecast } from '../utils/cache'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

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
    const forecast = loadForecast()
    const days = forecast && Array.isArray(forecast.days) ? forecast.days : []
    this.state.day = days[index] || null
  },

  build() {
    const screen = getDeviceInfo()
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

    const day = this.state.day
    const detail = day && day.detail ? day.detail : ''

    createWidget(widget.TEXT, {
      x: px(60),
      y: px(26),
      w: px(360),
      h: px(34),
      color: COLORS.white,
      text_size: px(26),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: day ? titleOf(day) : 'NWS text',
    })
    createWidget(widget.TEXT, {
      x: px(60),
      y: px(60),
      w: px(360),
      h: px(22),
      color: COLORS.grey,
      text_size: px(18),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: detail ? 'NWS text forecast' : 'NWS text not available',
    })

    // The watch wraps the text itself. Use the largest size that shows it all.
    const body = detail || fallbackOf(day)
    const box = { x: px(56), y: px(100), w: px(368), h: px(290) }
    const sizes = [px(20), px(18), px(16)]
    const fits = (size) => {
      const layout = getTextLayout(body, { text_size: size, text_width: box.w, wrapped: 1 })
      return !layout || !layout.height || layout.height <= box.h
    }
    const size = sizes.find(fits) || sizes[sizes.length - 1]
    // A text longer than the box at the smallest size ends with a dot-dot-dot.
    const cut = getTextLayout(body, {
      text_size: size,
      text_width: box.w,
      wrapped: 1,
      rows_max: Math.floor(box.h / (size + px(6))),
    })

    createWidget(widget.TEXT, {
      ...box,
      color: detail ? COLORS.white : COLORS.grey,
      text_size: size,
      align_h: align.LEFT,
      align_v: align.TOP,
      text_style: text_style.WRAP,
      text: cut && cut.text ? cut.text : body,
    })

    createWidget(widget.BUTTON, {
      x: px(170),
      y: px(414),
      w: px(140),
      h: px(46),
      radius: px(23),
      normal_color: COLORS.button,
      press_color: COLORS.buttonPress,
      color: COLORS.white,
      text_size: px(22),
      text: 'Back',
      click_func: () => back(),
    })
  },
})

function titleOf(day) {
  const parts = String(day.date || '').split('-')
  const label = day.label || ''
  if (parts.length === 3) {
    const month = MONTHS[Number(parts[1]) - 1]
    if (month) return `${label} ${Number(parts[2])} ${month}`.trim()
  }
  return label
}

function fallbackOf(day) {
  const text = day && day.text ? day.text : ''
  return text ? `${text}. No detailed text from NWS for this day.` : 'No detailed text from NWS for this day.'
}
