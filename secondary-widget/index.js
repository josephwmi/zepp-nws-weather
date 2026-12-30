// Home-screen widget for Zepp OS 2.x devices. It shows the saved forecast at
// a glance: place, temperature, condition, high and low, today's rain chance
// and amount, the next few hours, the next rain chance, and the source time.
// The user can pick a saved place and the page that opens on a tap. Round and
// square screens use their own layout.
import { getDeviceInfo } from '@zos/device'
import { buildWidgetView, paintWidgetView } from '../utils/widget-view'

const ui = {}

SecondaryWidget({
  build() {
    buildWidgetView(ui, getDeviceInfo())
  },

  onResume() {
    paintWidgetView(ui)
  },
})
