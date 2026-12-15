import { createWidget, widget, prop, align, text_style, getTextLayout, deleteWidget } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { back } from '@zos/router'
import { loadForecast } from '../utils/cache'
import { t, monthName, weekdayName } from '../utils/i18n'
import { loadSettings } from '../utils/settings'
import { paginate } from '../utils/layout'
import { splitDayText } from '../utils/text'
import { fixtureDay } from '../utils/fixture'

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
    let fixture = ''
    try {
      const value = !params ? null : typeof params === 'string' ? JSON.parse(params) : params
      if (value && typeof value.index === 'number') index = value.index
      if (value && typeof value.fixture === 'string') fixture = value.fixture
    } catch (error) {
      index = 0
    }
    this.settings = loadSettings()
    const forecast = loadForecast()
    const days = forecast && Array.isArray(forecast.days) ? forecast.days : []
    // A fixture day comes from the test hook, not from the forecast.
    this.state.day = (fixture && fixtureDay(fixture)) || days[index] || null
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
    // Round screens narrow at the bottom. Keep both page buttons inside the
    // circle with a smaller height, text size and width than on square screens.
    const round = width === height
    const buttonH = Math.round(height * (round ? 0.0833 : 0.096))
    const buttonY = Math.round(height * 0.8625)
    const buttonText = Math.round(width * (round ? 0.0417 : 0.0458))
    const gap = Math.round(width * (round ? 0.025 : 0.04))
    const halfW = round ? Math.round(width * 0.1917) : Math.round((contentW - gap) / 2)
    const sideX = round ? Math.round((width - halfW * 2 - gap) / 2) : margin

    const day = this.state.day
    const detail = day && day.detail ? day.detail : ''
    const body = detail || fallbackOf(day, say)
    const title = day ? titleOf(day, lang) : say('textDayTitle')
    const titleBox = {
      x: margin,
      y: Math.round(height * 0.054),
      w: contentW,
      h: Math.round(height * 0.07),
    }
    const titleStyle = {
      ...titleBox,
      color: COLORS.white,
      text_size: Math.round(width * 0.054),
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text: title,
    }
    createWidget(widget.TEXT, titleStyle)
    // A second copy, one pixel to the right, makes the day name look bold.
    createWidget(widget.TEXT, { ...titleStyle, x: titleBox.x + 1 })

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

    const box = { x: margin, y: Math.round(height * 0.208), w: contentW, h: Math.round(height * 0.6) }
    const heightOf = (size, text) => {
      const layout = getTextLayout(text, { text_size: size, text_width: box.w, wrapped: 1 })
      return layout && layout.height ? layout.height : 0
    }

    // A multi-day NWS text starts each day on a new line. The day name is
    // drawn twice, one pixel apart, so it looks bold.
    const sections = detail ? splitDayText(detail) : []
    if (sections.length) {
      const size = Math.round(width * (this.settings.big ? 0.043 : 0.0375))
      const lineHeight = Math.max(1, heightOf(size, 'X'))
      const pages = sectionPages(sections, box.h, size, heightOf, lineHeight)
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
            text: block.text,
          }
          if (block.type === 'label') {
            bodyWidgets.push(createWidget(widget.TEXT, style))
            bodyWidgets.push(createWidget(widget.TEXT, { ...style, x: box.x + 1 }))
          } else {
            bodyWidgets.push(createWidget(widget.TEXT, { ...style, text_style: text_style.WRAP }))
          }
        })
        subtitle.setProperty(prop.TEXT, say('textPage', { n: page + 1, m: pages.length }))
        if (nextButton) nextButton.setProperty(prop.TEXT, page < pages.length - 1 ? say('next') : say('done'))
      }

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
      return
    }

    // The watch wraps the text itself. Use the largest size that shows it on one
    // page. If even the smallest size is too long, the text goes on more pages
    // with a Next button, so no word is cut.
    const sizes = (this.settings.big ? SIZES_BIG : SIZES).map((share) => Math.round(width * share))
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

    let page = 0
    const nextButton = createWidget(widget.BUTTON, {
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
    showBack(sideX, halfW)

    const paint = () => {
      textWidget.setProperty(prop.TEXT, pages[page])
      subtitle.setProperty(prop.TEXT, say('textPage', { n: page + 1, m: pages.length }))
      nextButton.setProperty(prop.TEXT, page < pages.length - 1 ? say('next') : say('done'))
    }
    paint()
  },
})

// Put each day label and its text into pages that fit the body box.
function sectionPages(sections, boxH, size, heightOf, lineHeight) {
  const pages = []
  let page = { blocks: [], used: 0 }
  const startPage = () => {
    if (page.blocks.length) pages.push(page)
    page = { blocks: [], used: 0 }
  }
  for (const section of sections) {
    if (page.used + lineHeight * 2 > boxH) startPage()
    if (section.label) {
      page.blocks.push({ type: 'label', text: section.label, y: page.used, height: lineHeight })
      page.used += lineHeight
    }
    let rest = section.text
    while (rest) {
      const remaining = boxH - page.used
      if (remaining < lineHeight) {
        startPage()
        continue
      }
      const chunks = paginate(rest, (text) => heightOf(size, text), remaining)
      const chunk = chunks[0]
      const height = Math.max(lineHeight, heightOf(size, chunk))
      page.blocks.push({ type: 'text', text: chunk, y: page.used, height })
      page.used += height
      rest = chunks.slice(1).join(' ')
      if (rest) startPage()
    }
  }
  if (page.blocks.length) pages.push(page)
  return pages.length ? pages : [{ blocks: [] }]
}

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
