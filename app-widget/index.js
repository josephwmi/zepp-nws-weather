// Shortcut card for Zepp OS 3.0+ devices: swipe left from the watchface and
// add the Weather 7d card. It shows the same forecast as the home-screen
// widget, inside a card of its own height.
import { getAppWidgetSize, setAppWidgetSize } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { buildWidgetView, paintWidgetView } from '../utils/widget-view'

// The OS gives a card up to 60% of the screen height.
const CARD_HEIGHT_FRACTION = 0.6
const ui = {}

AppWidget({
  build() {
    const screen = getDeviceInfo()
    const height = Math.round(screen.height * CARD_HEIGHT_FRACTION)
    try {
      if (typeof setAppWidgetSize === 'function') setAppWidgetSize({ h: height })
    } catch (error) {
      // Older firmware uses the card size it gives us.
    }
    let cardHeight = height
    try {
      if (typeof getAppWidgetSize === 'function') {
        const size = getAppWidgetSize()
        if (size && Number(size.h) > 0) cardHeight = Number(size.h)
      }
    } catch (error) {
      // Keep the fallback height.
    }
    buildWidgetView(ui, screen, cardHeight, true)
  },

  onResume() {
    paintWidgetView(ui)
  },
})
