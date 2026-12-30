import { createWidget, widget, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { loadCoords, loadForecast } from '../utils/cache'
import { t } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings } from '../utils/settings'
import { themeColors } from '../utils/theme'

// The next 24 hours: time, temperature, rain chance and rain amount. A tap
// on the temperature on the main page opens this page.
Page({
  onInit() {
    this.forecast = loadForecast()
    this.coords = loadCoords()
    this.settings = loadSettings()
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    // Center the 480 x 480 design area on taller square screens.
    const top = Math.max(0, Math.round((screen.height - 480 * (screen.width / 480)) / 2))
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

    createWidget(widget.TEXT, {
      x: px(60),
      y: px(26) + top,
      w: px(360),
      h: px(38),
      color: COLORS.white,
      text_size: px(27),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('hoursTitle'),
    })

    const forecast = this.forecast
    const hours = forecast && Array.isArray(forecast.hours) ? forecast.hours.slice(0, 24) : []
    const u = displayUnits(forecast, this.settings.units, this.settings.wind)

    if (!hours.length) {
      createWidget(widget.TEXT, {
        x: px(60),
        y: px(170) + top,
        w: px(360),
        h: px(120),
        color: COLORS.grey,
        text_size: px(25),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text_style: text_style.WRAP,
        text: say('hoursEmpty'),
      })
      return
    }

    const coords = this.coords
    const approx = coords && coords.approx ? '~ ' : ''
    const place = coords && coords.approx && coords.city ? coords.city : forecast.locationLabel || ''
    createWidget(widget.TEXT, {
      x: px(60),
      y: px(64) + top,
      w: px(360),
      h: px(26),
      color: COLORS.grey,
      text_size: px(20),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: `${approx}${place}`,
    })

    const rows = hours.map((hour, index) => ({
      time: index === 0 ? say('nowLabel') : hour.time || '',
      temp: `${degreeOf(u.tempOf(hour.temp))}${u.temp}`,
      rain: hour.pop === null || hour.pop === undefined ? '' : say('rainPctShort', { v: hour.pop }),
      amount: u.rainText(hour.rain),
    }))

    createWidget(widget.SCROLL_LIST, {
      x: px(50),
      y: px(100) + top,
      w: px(380),
      h: px(340),
      item_space: px(8),
      snap_to_center: true,
      item_config: [
        {
          item_height: px(72),
          item_bg_color: COLORS.row,
          item_bg_radius: px(20),
          text_view: [
            { x: px(24), y: px(18), w: px(108), h: px(36), color: COLORS.white, text_size: px(26), key: 'time' },
            { x: px(138), y: px(18), w: px(100), h: px(36), color: COLORS.accent, text_size: px(26), key: 'temp' },
            { x: px(250), y: px(9), w: px(112), h: px(28), color: COLORS.grey, text_size: px(21), key: 'rain' },
            { x: px(250), y: px(37), w: px(112), h: px(24), color: COLORS.accent, text_size: px(18), key: 'amount' },
          ],
          text_view_count: 4,
        },
      ],
      item_config_count: 1,
      data_array: rows,
      data_count: rows.length,
    })
  },
})

function degreeOf(value) {
  return value === null || value === undefined ? '--' : `${value}°`
}
