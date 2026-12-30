import { createWidget, widget, prop, align, deleteWidget } from '@zos/ui'
import { px } from '@zos/utils'
import { getDeviceInfo } from '@zos/device'
import { back, replace } from '@zos/router'
import { loadPlaces, saveCoords, savePlace } from '../utils/cache'
import { loadSettings, saveSettings } from '../utils/settings'
import { placeAddStatus } from '../utils/format'
import { shortForecast } from '../utils/text'
import { t } from '../utils/i18n'
import { BasePage } from '@zeppos/zml/base-page'
import { themeColors } from '../utils/theme'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const COLS = 7
const MAX_QUERY = 32

// Find a city with the Open-Meteo city search. A built-in letter grid works on
// every watch, without the system keyboard page. A result tap saves the city
// as a place and uses it. BasePage gives this page the `this.request` helper.
Page(
  BasePage({
    onInit() {
      this.settings = loadSettings()
      this.colors = themeColors(this.settings)
      this.query = ''
      this.busy = false
      this.results = []
      this.widgets = []
      this.queryWidget = null
      this.destroyed = false
      this.lang = this.settings.lang
      this.say = (key, vars) => t(this.lang, key, vars)
    },

    build() {
      const screen = getDeviceInfo()
      this.top = Math.max(0, Math.round((screen.height - 480 * (screen.width / 480)) / 2))
      createWidget(widget.FILL_RECT, { x: 0, y: 0, w: screen.width, h: screen.height, color: this.colors.bg })
      createWidget(widget.TEXT, {
        x: px(40),
        y: px(24) + this.top,
        w: px(400),
        h: px(34),
        color: this.colors.white,
        text_size: px(24),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: this.say('searchTitle'),
      })
      createWidget(widget.FILL_RECT, {
        x: px(42),
        y: px(64) + this.top,
        w: px(396),
        h: px(36),
        radius: px(18),
        color: this.colors.row,
      })
      this.queryWidget = createWidget(widget.TEXT, {
        x: px(54),
        y: px(64) + this.top,
        w: px(372),
        h: px(36),
        color: this.colors.white,
        text_size: px(21),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: this.say('searchPrompt'),
      })
      this.showType()
    },

    clearDynamic() {
      this.widgets.forEach((item) => {
        try {
          deleteWidget(item)
        } catch (error) {
          // Already deleted.
        }
      })
      this.widgets = []
    },

    add(type, options) {
      const item = createWidget(type, options)
      this.widgets.push(item)
      return item
    },

    paintQuery() {
      const text = this.query || this.say('searchPrompt')
      if (this.queryWidget) this.queryWidget.setProperty(prop.TEXT, shortForecast(text, 28))
    },

    addButton(x, y, w, h, text, click) {
      return this.add(widget.BUTTON, {
        x: px(x),
        y: px(y) + this.top,
        w: px(w),
        h: px(h),
        radius: px(h / 2),
        normal_color: this.colors.button,
        press_color: this.colors.buttonPress,
        color: this.colors.white,
        text_size: px(19),
        text,
        click_func: click,
      })
    },

    showType() {
      this.clearDynamic()
      this.paintQuery()
      const gap = 6
      const gridX = 42
      const gridW = 396
      const cellW = Math.floor((gridW - gap * (COLS - 1)) / COLS)
      // Touch targets are at least 42 px high on the letter grid and 44 px
      // on the control buttons, for use with large fingers and in Large mode.
      const cellH = 42
      const rowGap = 5
      const gridY = 110
      for (let index = 0; index < LETTERS.length; index += 1) {
        const row = Math.floor(index / COLS)
        const col = index % COLS
        const letter = LETTERS.charAt(index)
        this.add(widget.BUTTON, {
          x: px(gridX + col * (cellW + gap)),
          y: px(gridY + row * (cellH + rowGap)) + this.top,
          w: px(cellW),
          h: px(cellH),
          radius: px(12),
          normal_color: this.colors.button,
          press_color: this.colors.buttonPress,
          color: this.colors.white,
          text_size: px(21),
          text: letter,
          click_func: () => this.tapLetter(letter),
        })
      }
      const controlY = 302
      const controlW = 126
      this.addButton(gridX, controlY, controlW, 44, this.say('searchDel'), () => this.tapDelete())
      this.addButton(gridX + controlW + 9, controlY, controlW, 44, this.say('searchSpace'), () => this.tapLetter(' '))
      this.addButton(gridX + (controlW + 9) * 2, controlY, controlW, 44, this.say('searchAction'), () => this.runSearch())
      this.addButton(150, 378, 180, 48, this.say('back'), () => back())
    },

    tapLetter(letter) {
      if (this.busy || this.query.length >= MAX_QUERY) return
      this.query += letter
      this.paintQuery()
    },

    tapDelete() {
      if (this.busy) return
      this.query = this.query.slice(0, -1)
      this.paintQuery()
    },

    showMessage(text) {
      this.clearDynamic()
      this.add(widget.TEXT, {
        x: px(54),
        y: px(150) + this.top,
        w: px(372),
        h: px(130),
        color: this.colors.grey,
        text_size: px(23),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text,
      })
      this.addButton(150, 378, 180, 48, this.say('back'), () => this.showType())
    },

    runSearch() {
      const query = this.query.trim()
      if (!query || this.busy) return
      this.busy = true
      this.clearDynamic()
      this.add(widget.TEXT, {
        x: px(54),
        y: px(160) + this.top,
        w: px(372),
        h: px(100),
        color: this.colors.grey,
        text_size: px(24),
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
        text: `${this.say('searchAction')}...`,
      })
      this.request({ method: 'GEOCODE_SEARCH', params: { query, lang: this.lang } }, { timeout: 15000 })
        .then((reply) => {
          this.busy = false
          if (this.destroyed) return
          const results = reply && reply.ok && reply.data && Array.isArray(reply.data.results) ? reply.data.results : null
          if (!results) {
            this.showMessage(this.say('searchFailed'))
            return
          }
          if (!results.length) {
            this.showMessage(this.say('searchNoResult'))
            return
          }
          this.results = results
          this.showResults()
        })
        .catch(() => {
          this.busy = false
          if (!this.destroyed) this.showMessage(this.say('searchFailed'))
        })
    },

    showResults() {
      this.clearDynamic()
      const rows = this.results.map((place) => ({
        label: shortForecast(place.labelText || place.label || '', 32),
      }))
      this.add(widget.SCROLL_LIST, {
        x: px(42),
        y: px(110) + this.top,
        w: px(396),
        h: px(258),
        item_space: px(8),
        snap_to_center: true,
        item_config: [
          {
            item_height: px(62),
            item_bg_color: this.colors.row,
            item_bg_radius: px(20),
            text_view: [{ x: px(20), y: px(15), w: px(356), h: px(32), color: this.colors.white, text_size: px(21), key: 'label' }],
            text_view_count: 1,
          },
        ],
        item_config_count: 1,
        data_array: rows,
        data_count: rows.length,
        item_click_func: (list, index) => this.pick(this.results[index]),
      })
      this.addButton(130, 378, 220, 48, this.say('back'), () => this.showType())
    },

    pick(place) {
      if (!place) return
      const item = { lat: Number(place.lat), lon: Number(place.lon), label: String(place.label || place.name || '') }
      const status = placeAddStatus(loadPlaces(), item)
      if (status === 'full') {
        replace({ url: 'page/menu', params: JSON.stringify({ notice: 'placesFull' }) })
        return
      }
      if (status === 'invalid') return
      if (!status) savePlace(item)
      saveSettings({ place: 'pinned' })
      saveCoords(item.lat, item.lon)
      replace({ url: 'page/index' })
    },

    onDestroy() {
      this.destroyed = true
      this.clearDynamic()
    },
  })
)
