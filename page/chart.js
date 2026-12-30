import { createWidget, widget, align } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadForecast } from '../utils/cache'
import { t, weekdayName } from '../utils/i18n'
import { displayUnits } from '../utils/units'
import { loadSettings } from '../utils/settings'
import { dayLengthText, moonPhaseKey } from '../utils/format'
import { themeColors } from '../utils/theme'

// Simple 7-day temperature chart: one bar for each day from the low to the
// high, with the numbers above and below. A tap on the high / low line on the
// main page opens this page.
Page({
  onInit() {
    this.forecast = loadForecast()
    this.settings = loadSettings()
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const width = screen.width
    const height = screen.height
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    const top = Math.max(0, Math.round((height - 480 * (width / 480)) / 2))
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg })

    createWidget(widget.TEXT, {
      x: px(40),
      y: px(20) + top,
      w: px(400),
      h: px(34),
      color: COLORS.white,
      text_size: px(25),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('chartTitle'),
    })

    const forecast = this.forecast
    const days = forecast && Array.isArray(forecast.days) ? forecast.days.slice(0, 7) : []
    const u = displayUnits(forecast, this.settings.units, this.settings.wind)
    const today = days[0] || {}
    const subtitle = [today.sunrise ? say('rise', { v: today.sunrise }) : '', today.sunset ? say('set', { v: today.sunset }) : '']
      .filter(Boolean)
      .join('  ')
    const extra = []
    const dayLen = dayLengthText(today.sunrise, today.sunset, say)
    if (dayLen) extra.push(`${say('dayLengthLabel')} ${dayLen}`)
    const moonKey = moonPhaseKey(today.date || Date.now())
    if (moonKey) extra.push(`${say('moonLabel')}: ${say(moonKey)}`)
    const info = [subtitle, extra.join(' · ')].filter(Boolean).join('\n')
    createWidget(widget.TEXT, {
      x: px(50),
      y: px(58) + top,
      w: px(380),
      h: px(52),
      color: COLORS.grey,
      text_size: px(16),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: info,
    })

    const backButton = () => {
      createWidget(widget.BUTTON, {
        x: px(150),
        y: px(396) + top,
        w: px(180),
        h: px(44),
        radius: px(22),
        normal_color: COLORS.button,
        press_color: COLORS.buttonPress,
        color: COLORS.white,
        text_size: px(21),
        text: say('back'),
        click_func: () => back(),
      })
    }

    const points = days.filter((day) => day && (day.hi !== null || day.lo !== null))
    if (!points.length) {
      createWidget(widget.TEXT, {
        x: px(60),
        y: px(180) + top,
        w: px(360),
        h: px(100),
        color: COLORS.grey,
        text_size: px(24),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: say('noData'),
      })
      backButton()
      return
    }

    const lows = points.map((day) => (day.lo !== null && day.lo !== undefined ? day.lo : day.hi))
    const highs = points.map((day) => (day.hi !== null && day.hi !== undefined ? day.hi : day.lo))
    let min = Math.min.apply(null, lows.concat(highs).map((v) => u.tempOf(v)))
    let max = Math.max.apply(null, lows.concat(highs).map((v) => u.tempOf(v)))
    if (max === min) {
      max += 2
      min -= 2
    }

    const chartX = 64
    const chartY = 128
    const chartW = 352
    const chartH = 190
    const slot = chartW / points.length
    const barW = Math.min(22, Math.max(10, Math.round(slot * 0.42)))
    const yOf = (value) => chartY + chartH - Math.round(((value - min) / (max - min)) * chartH)

    points.forEach((day, index) => {
      const hi = u.tempOf(day.hi !== null && day.hi !== undefined ? day.hi : day.lo)
      const lo = u.tempOf(day.lo !== null && day.lo !== undefined ? day.lo : day.hi)
      const topY = yOf(Math.max(hi, lo))
      const bottomY = yOf(Math.min(hi, lo))
      const x = Math.round(chartX + slot * index + (slot - barW) / 2)
      createWidget(widget.FILL_RECT, {
        x: px(x),
        y: px(topY) + top,
        w: px(barW),
        h: px(Math.max(6, bottomY - topY)),
        radius: px(Math.min(6, barW / 2)),
        color: COLORS.accent,
      })
      createWidget(widget.TEXT, {
        x: px(Math.round(chartX + slot * index)),
        y: px(topY - 24) + top,
        w: px(Math.round(slot)),
        h: px(22),
        color: COLORS.white,
        text_size: px(15),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: `${hi}°`,
      })
      createWidget(widget.TEXT, {
        x: px(Math.round(chartX + slot * index)),
        y: px(bottomY + 2) + top,
        w: px(Math.round(slot)),
        h: px(22),
        color: COLORS.grey,
        text_size: px(15),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: `${lo}°`,
      })
      createWidget(widget.TEXT, {
        x: px(Math.round(chartX + slot * index)),
        y: px(chartY + chartH + 28) + top,
        w: px(Math.round(slot)),
        h: px(24),
        color: COLORS.accent,
        text_size: px(15),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: weekdayName(day.date, lang) || day.label || '',
      })
    })

    createWidget(widget.TEXT, {
      x: px(40),
      y: px(366) + top,
      w: px(400),
      h: px(22),
      color: COLORS.grey,
      text_size: px(15),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: `${min}° — ${max}° ${u.temp}`,
    })
    backButton()
  },
})
