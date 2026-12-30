import { createWidget, widget, prop, align, text_style, getTextLayout } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { t } from '../utils/i18n'
import { loadSettings } from '../utils/settings'
import { loadLastError, loadLocationInfo } from '../utils/cache'
import { themeColors } from '../utils/theme'

// Short help for the source line and the status messages on the main page.
// The second page is shown with the Next button, as on the text page.
Page({
  state: {},

  onInit() {
    this.settings = loadSettings()
    this.locationInfo = loadLocationInfo()
    this.lastError = loadLastError()
  },

  build() {
    const screen = getDeviceInfo()
    const COLORS = themeColors(this.settings)
    const width = screen.width
    const height = screen.height
    const lang = this.settings.lang
    const say = (key, vars) => t(lang, key, vars)
    const info = this.locationInfo || {}
    const diagGps = info.gps || '--'
    const diagPerm = info.permission || '--'
    const lastError = this.lastError
    const errorClock = lastError && lastError.at ? new Date(lastError.at) : null
    const errText = lastError
      ? `${lastError.message}${errorClock && !isNaN(errorClock.getTime()) ? ` (${String(errorClock.getHours()).padStart(2, '0')}:${String(errorClock.getMinutes()).padStart(2, '0')})` : ''}`
      : say('none')
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: width, h: height, color: COLORS.bg })

    // Round screens narrow at the bottom. Keep both buttons inside the circle
    // with a smaller height, text size and width than on square screens.
    const round = width === height
    const margin = Math.round(width * 0.117)
    const contentW = width - margin * 2
    const buttonH = Math.max(44, Math.round(height * (round ? 0.0833 : 0.096)))
    const gap = Math.round(width * (round ? 0.025 : 0.04))
    const halfW = round ? Math.round(width * 0.1917) : Math.round((contentW - gap) / 2)
    const buttonX = round ? Math.round((width - halfW * 2 - gap) / 2) : margin
    const buttonY = Math.round(height * 0.8625)
    const buttonText = Math.round(width * (round ? 0.0417 : 0.0458))

    const bodyY = Math.round(height * 0.2)
    const bodyH = Math.round(height * 0.61)

    const pages = [
      {
        title: say('helpSourceTitle'),
        body: [
          `NWS: ${say('helpSourceNws')}`,
          `NWS+Open-Meteo: ${say('helpSourceBoth')}`,
          `Open-Meteo: ${say('helpSourceOpen')}`,
          `${say('textMark').trim()} / ${say('noTextMark').trim()}: ${say('helpSourceText')}`,
          `14:25: ${say('helpSourceTime')}`,
          `${say('ageHour', { n: 2 })}: ${say('helpSourceAge')}`,
        ].join('\n'),
      },
      {
        title: say('helpStatusTitle'),
        body: [
          `${say('phoneOff')}: ${say('helpOffline')}`,
          `${say('weatherErr')}: ${say('helpError')}`,
          `${say('nwsDown')}: ${say('helpNwsDown')}`,
          `${say('locating')}: ${say('helpLocating')}`,
          `${say('waitingGps')}: ${say('helpWaitingGps')}`,
          `${say('gpsDenied')}: ${say('helpGpsDenied')}`,
          `~: ${say('helpApprox')}`,
          say('helpDiag', { gps: diagGps, perm: diagPerm }),
          `${say('noData')}: ${say('helpNoData')}`,
          `${say('updating').trim()}: ${say('helpUpdating')}`,
          `${say('alertsSetting')}: ${say('helpAlerts')}`,
          `${say('lastErrorLabel')}: ${errText}`,
        ].join('\n'),
      },
    ]

    createWidget(widget.TEXT, {
      x: margin,
      y: Math.round(height * 0.054),
      w: contentW,
      h: Math.round(height * 0.07),
      color: COLORS.white,
      text_size: Math.round(width * 0.054),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: say('helpTitle'),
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
      text: pages[0].title,
    })
    // Use the largest text size that keeps both pages inside the body box.
    // Longer languages use a smaller size instead of clipping the last line.
    const bodySizes = [0.035, 0.0325, 0.03, 0.0275, 0.025, 0.0235, 0.022].map((share) => Math.round(width * share))
    const measure = (text, size) => {
      const layout = getTextLayout(text, { text_size: size, text_width: contentW, wrapped: 1 })
      return layout && layout.height ? layout.height : 0
    }
    const bodyLimit = bodyH - Math.max(2, Math.round(height * 0.01))
    const bodySize =
      bodySizes.find((size) =>
        pages.every((item) =>
          item.body
            .split('\n')
            .reduce((sum, line) => sum + measure(line, size), 0) <= bodyLimit
        )
      ) || bodySizes[bodySizes.length - 1]
    const bodyWidget = createWidget(widget.TEXT, {
      x: margin,
      y: bodyY,
      w: contentW,
      h: bodyH,
      color: COLORS.white,
      text_size: bodySize,
      align_h: align.LEFT,
      align_v: align.TOP,
      text_style: text_style.WRAP,
      text: pages[0].body,
    })

    const showButton = (x, text, click) =>
      createWidget(widget.BUTTON, {
        x,
        y: buttonY,
        w: halfW,
        h: buttonH,
        radius: Math.round(buttonH / 2),
        normal_color: COLORS.button,
        press_color: COLORS.buttonPress,
        color: COLORS.white,
        text_size: buttonText,
        text,
        click_func: click,
      })

    showButton(buttonX, say('back'), () => back())
    let page = 0
    const nextButton = showButton(buttonX + halfW + gap, say('next'), () => {
      if (page < pages.length - 1) {
        page += 1
        paint()
      } else {
        back()
      }
    })

    const paint = () => {
      subtitle.setProperty(prop.TEXT, pages[page].title)
      bodyWidget.setProperty(prop.TEXT, pages[page].body)
      nextButton.setProperty(prop.TEXT, page < pages.length - 1 ? say('next') : say('done'))
    }
    paint()
  },
})
