import { createWidget, widget, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { push } from '@zos/router'
import { loadForecast } from '../utils/cache'
import { shortForecast } from '../utils/text'
import { t, weekdayName } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings } from '../utils/settings'
import { conditionText } from '../utils/conditions'
import { themeColors } from '../utils/theme'

// A row has 202 px for the condition. 19 characters at 18 px keeps
// "Snow Showers Likely" whole. The large text rows use 20 px and 18 characters.
const ROW_TEXT_MAX = 19
const ROW_TEXT_MAX_BIG = 18

// Row sizes in design units (480 wide), the same units as px().
const ROW_NORMAL = {
  height: 94,
  day: { y: 6, h: 30, s: 25 },
  highLow: { y: 8, h: 28, s: 23 },
  rain: { y: 12, h: 22, s: 18 },
  text: { y: 38, h: 22, s: 18 },
  wind: { y: 38, h: 22, s: 18 },
  sun: { y: 62, h: 26, s: 21 },
}

const ROW_BIG = {
  height: 104,
  day: { y: 6, h: 32, s: 28 },
  highLow: { y: 10, h: 30, s: 26 },
  rain: { y: 14, h: 24, s: 20 },
  text: { y: 42, h: 24, s: 20 },
  wind: { y: 42, h: 24, s: 20 },
  sun: { y: 72, h: 28, s: 24 },
}

Page({
  onInit() {
    this.forecast = loadForecast()
    this.settings = loadSettings()
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    const big = this.settings.big
    const R = big ? ROW_BIG : ROW_NORMAL
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: COLORS.bg })

    const forecast = this.forecast
    const days = forecast && Array.isArray(forecast.days) ? forecast.days.slice(0, 7) : []
    const u = displayUnits(forecast, this.settings.units, this.settings.wind)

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
        text: say('noForecast'),
      })
      return
    }

    const rows = days.map((day) => {
      const amount = u.rainText(day.rain)
      const parts = []
      if (day.pop !== null && day.pop !== undefined) {
        parts.push(amount ? say('rainPctShort', { v: day.pop }) : say('rainPct', { v: day.pop }))
      }
      if (amount) parts.push(amount)
      return {
        day: weekdayName(day.date, lang) || day.label || '',
        highLow: `${degreeOf(u.tempOf(day.hi))} / ${degreeOf(u.tempOf(day.lo))}`,
        text: shortForecast(conditionText(day.text, lang), big ? ROW_TEXT_MAX_BIG : ROW_TEXT_MAX),
        rain: parts.join(' · '),
        wind: u.speedOf(day.windSpeed) === null ? '' : `${day.windDir ? day.windDir + ' ' : ''}${u.speedOf(day.windSpeed)} ${u.wind}`,
        sun: sunOf(day, say),
      }
    })

    createWidget(widget.SCROLL_LIST, {
      x: px(50),
      y: px(80),
      w: px(380),
      h: px(320),
      item_space: px(10),
      snap_to_center: true,
      item_config: [
        {
          item_height: px(R.height),
          item_bg_color: COLORS.row,
          item_bg_radius: px(24),
          text_view: [
            { x: px(20), y: px(R.day.y), w: px(80), h: px(R.day.h), color: COLORS.white, text_size: px(R.day.s), key: 'day' },
            { x: px(104), y: px(R.highLow.y), w: px(126), h: px(R.highLow.h), color: COLORS.accent, text_size: px(R.highLow.s), key: 'highLow' },
            { x: px(230), y: px(R.rain.y), w: px(130), h: px(R.rain.h), color: COLORS.grey, text_size: px(R.rain.s), key: 'rain' },
            { x: px(20), y: px(R.text.y), w: px(202), h: px(R.text.h), color: COLORS.grey, text_size: px(R.text.s), key: 'text' },
            { x: px(226), y: px(R.wind.y), w: px(136), h: px(R.wind.h), color: COLORS.grey, text_size: px(R.wind.s), key: 'wind' },
            { x: px(20), y: px(R.sun.y), w: px(342), h: px(R.sun.h), color: COLORS.accent, text_size: px(R.sun.s), key: 'sun' },
          ],
          text_view_count: 6,
        },
      ],
      item_config_count: 1,
      data_array: rows,
      data_count: rows.length,
      // A tap opens the NWS text forecast of the day. A day without text opens a
      // page that says so, so the tap is never ignored.
      item_click_func: (list, index) => days[index] && push({ url: 'page/text', params: { index } }),
    })
  },
})

function degreeOf(value) {
  return value === null || value === undefined ? '--' : `${value}°`
}

function sunOf(day, say) {
  const parts = []
  if (day.sunrise) parts.push(say('rise', { v: day.sunrise }))
  if (day.sunset) parts.push(say('set', { v: day.sunset }))
  if (day.uv !== null && day.uv !== undefined) parts.push(say('uv', { v: day.uv }))
  return parts.join('  ')
}
