import { createWidget, widget, prop, align, text_style } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { t } from '../utils/i18n'
import { loadSettings } from '../utils/settings'

const COLORS = {
  bg: 0x0b1020,
  white: 0xffffff,
  grey: 0x9fb0c9,
  button: 0x1f2b45,
  buttonPress: 0x2f4066,
}

// Short help for the source line and the status messages on the main page.
// The second page is shown with the Next button, as on the text page.
Page({
  state: {},

  onInit() {
    this.settings = loadSettings()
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
    const buttonH = Math.round(height * 0.096)
    const gap = Math.round(width * 0.04)
    const halfW = Math.round((contentW - gap) / 2)
    const buttonY = Math.round(height * 0.8625)
    const buttonText = Math.round(width * 0.0458)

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
          `${say('noData')}: ${say('helpNoData')}`,
          `${say('updating').trim()}: ${say('helpUpdating')}`,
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
    const bodyWidget = createWidget(widget.TEXT, {
      x: margin,
      y: Math.round(height * 0.2),
      w: contentW,
      h: Math.round(height * 0.61),
      color: COLORS.white,
      text_size: Math.round(width * 0.035),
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

    showButton(margin, say('back'), () => back())
    let page = 0
    const nextButton = showButton(margin + halfW + gap, say('next'), () => {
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
