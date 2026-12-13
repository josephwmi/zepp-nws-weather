import { createWidget, widget, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { loadForecast } from '../utils/cache'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  accent: 0x6fc4f2,
  row: 0x18213a,
}

Page({
  onInit() {
    this.forecast = loadForecast()
  },

  build() {
    const screen = getDeviceInfo()
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

    const forecast = this.forecast
    const days = forecast && Array.isArray(forecast.days) ? forecast.days.slice(0, 7) : []
    const unit = (forecast && forecast.unit) || { temp: 'F', wind: 'mph' }

    if (!days.length) {
      createWidget(widget.TEXT, {
        x: px(60),
        y: px(160),
        w: px(360),
        h: px(140),
        color: COLORS.grey,
        text_size: px(26),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text_style: text_style.WRAP,
        text: 'No forecast yet. Open the main page once.',
      })
      return
    }

    const rows = days.map((day) => ({
      day: day.label,
      highLow: `${degree(day.hi)} / ${degree(day.lo)}`,
      text: day.text || '',
      rain: day.pop === null || day.pop === undefined ? '' : `${day.pop}% rain`,
      wind: day.windSpeed === null || day.windSpeed === undefined ? '' : `${day.windDir ? day.windDir + ' ' : ''}${day.windSpeed} ${unit.wind}`,
      sun: sunOf(day),
    }))

    createWidget(widget.SCROLL_LIST, {
      x: px(18),
      y: px(30),
      w: px(444),
      h: px(420),
      item_space: px(10),
      snap_to_center: true,
      item_config: [
        {
          item_height: px(94),
          item_bg_color: COLORS.row,
          item_bg_radius: px(24),
          text_view: [
            { x: px(22), y: px(6), w: px(96), h: px(30), color: COLORS.white, text_size: px(25), key: 'day' },
            { x: px(122), y: px(8), w: px(148), h: px(28), color: COLORS.accent, text_size: px(23), key: 'highLow' },
            { x: px(276), y: px(12), w: px(146), h: px(22), color: COLORS.grey, text_size: px(19), key: 'rain' },
            { x: px(22), y: px(40), w: px(194), h: px(22), color: COLORS.grey, text_size: px(18), key: 'text' },
            { x: px(222), y: px(40), w: px(198), h: px(22), color: COLORS.grey, text_size: px(18), key: 'wind' },
            { x: px(22), y: px(66), w: px(400), h: px(22), color: COLORS.accent, text_size: px(18), key: 'sun' },
          ],
          text_view_count: 6,
        },
      ],
      item_config_count: 1,
      data_array: rows,
      data_count: rows.length,
    })
  },
})

function degree(value) {
  return value === null || value === undefined ? '--' : `${value}°`
}

function sunOf(day) {
  const parts = []
  if (day.sunrise) parts.push(`Rise ${day.sunrise}`)
  if (day.sunset) parts.push(`Set ${day.sunset}`)
  if (day.uv !== null && day.uv !== undefined) parts.push(`UV ${day.uv}`)
  return parts.join('  ')
}
