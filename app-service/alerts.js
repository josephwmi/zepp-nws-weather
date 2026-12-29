// Background warning service. It runs after the app is closed, gets a new
// forecast through the phone side every 30 minutes, saves it for the app and
// the widget, and shows a watch notification for each new weather warning.
import { BasePage } from '@zeppos/zml/base/base-page'
import { pagePlugin as messagingPlugin } from '@zeppos/zml/3.0/module/messaging/plugin/page'
import { Time } from '@zos/sensor'
import { notify } from '@zos/notification'
import { FRESH_MS, loadCoords, loadForecast, saveCoords, saveForecast } from '../utils/cache'
import { loadSettings } from '../utils/settings'
import { refreshStore } from '../utils/store'
import { newAlertEvents } from '../utils/format'
import { validPoint } from '../utils/location'
import { t } from '../utils/i18n'

// After a failed phone or weather request, wait this long before the next try.
const RETRY_MS = 5 * 60 * 1000
// A request that never answers must not block the next check.
const BUSY_MS = 45 * 1000

BasePage.use(messagingPlugin)

AppService(
  BasePage({
    state: {},

    onInit() {
      this.busy = false
      this.busySince = 0
      this.seq = 0
      this.lastTry = 0
      this.destroyed = false
      this.time = new Time()
      this.onMinute = () => this.tick()
      this.time.onPerMinute(this.onMinute)
      this.tick()
    },

    onDestroy() {
      this.destroyed = true
    },

    tick() {
      if (this.destroyed) return
      const now = Date.now()
      if (this.busy) {
        if (now - this.busySince < BUSY_MS) return
        // The phone did not answer. Allow a new try at this tick.
        this.busy = false
        this.busySince = 0
        this.seq += 1
        this.lastTry = 0
      }
      refreshStore()
      const settings = loadSettings()
      if (!settings.alerts) return
      if (this.lastTry > 0 && now - this.lastTry < RETRY_MS) return
      const forecast = loadForecast()
      if (forecast && forecast.savedAt && now - forecast.savedAt < FRESH_MS) return
      this.fetchAndNotify(settings.lang)
    },

    fetchAndNotify(lang) {
      if (this.destroyed || this.busy) return
      this.busy = true
      this.busySince = Date.now()
      const seq = (this.seq += 1)
      const startedAt = this.busySince
      this.lastTry = startedAt
      this.coordsOf()
        .then((coords) => {
          if (!coords) throw new Error('no coordinates')
          if (this.destroyed || this.seq !== seq) return null
          return this.request(
            { method: 'WEATHER_GET', params: { lat: coords.lat, lon: coords.lon } },
            { timeout: 30000 },
          )
        })
        .then((reply) => {
          if (!reply || this.destroyed || this.seq !== seq) return
          if (!reply.ok || !reply.data) throw new Error('weather request failed')
          refreshStore()
          const previous = loadForecast()
          // A newer forecast saved by the watch page stays on the watch.
          if (previous && previous.savedAt && previous.savedAt > startedAt) return
          const stored = saveForecast(reply.data)
          const events = newAlertEvents(previous, stored)
          if (events.length) this.notifyEvents(events, lang)
        })
        .catch(() => {
          // Offline or no position: try again after RETRY_MS.
        })
        .then(() => {
          if (this.seq === seq) {
            this.busy = false
            this.busySince = 0
          }
        })
    },

    coordsOf() {
      const saved = loadCoords()
      if (saved) return Promise.resolve(saved)
      return this.request({ method: 'LOCATION_APPROX' }, { timeout: 15000 })
        .then((reply) => {
          const data = reply && reply.ok && reply.data
          const lat = data ? Number(data.lat) : NaN
          const lon = data ? Number(data.lon) : NaN
          if (!validPoint(lat, lon)) return null
          refreshStore()
          saveCoords(lat, lon, true, data.city ? String(data.city) : '')
          return { lat, lon }
        })
        .catch(() => null)
    },

    notifyEvents(events, lang) {
      if (this.destroyed) return
      const say = (key) => t(lang, key)
      try {
        notify({
          title: say('alertNotifyTitle'),
          content: events.join(', '),
          actions: [{ text: say('openApp'), file: 'page/index' }],
          vibrate: 5,
        })
      } catch (error) {
        // No notification permission or the notification center is blocked.
      }
    },
  }),
)
