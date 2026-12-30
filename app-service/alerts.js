// Background warning service. It runs after the app is closed, gets a new
// forecast through the phone side on the refresh interval, saves it for the
// app and the widget, and shows a watch notification for each new weather
// warning that passes the severity and quiet-hour settings.
import { BasePage } from '@zeppos/zml/base/base-page'
import { pagePlugin as messagingPlugin } from '@zeppos/zml/3.0/module/messaging/plugin/page'
import { Time } from '@zos/sensor'
import { notify } from '@zos/notification'
import {
  loadCoords,
  loadForecast,
  saveCoords,
  saveForecast,
  saveLastError,
  savePlaceForecast,
} from '../utils/cache'
import { loadSettings } from '../utils/settings'
import { refreshStore } from '../utils/store'
import { inQuietHours, newAlertEventsAtLevel, serviceDue } from '../utils/format'
import { validPoint } from '../utils/location'
import { t } from '../utils/i18n'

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
      if (!serviceDue(now, settings, loadForecast(), this.lastTry)) return
      this.fetchAndNotify(settings)
    },

    fetchAndNotify(settings) {
      if (this.destroyed || this.busy) return
      this.busy = true
      this.busySince = Date.now()
      const seq = (this.seq += 1)
      const startedAt = this.busySince
      this.lastTry = startedAt
      let usedCoords = null
      this.coordsOf()
        .then((coords) => {
          if (!coords) throw new Error('no coordinates')
          if (this.destroyed || this.seq !== seq) return null
          usedCoords = coords
          return this.request(
            { method: 'WEATHER_GET', params: { lat: coords.lat, lon: coords.lon } },
            { timeout: 30000 },
          )
        })
        .then((reply) => {
          if (!reply || this.destroyed || this.seq !== seq) return
          if (!reply.ok || !reply.data) {
            saveLastError((reply && reply.error) || 'weather request failed')
            throw new Error('weather request failed')
          }
          refreshStore()
          const previous = loadForecast()
          // A newer forecast saved by the watch page stays on the watch.
          if (previous && previous.savedAt && previous.savedAt > startedAt) return
          const stored = saveForecast(reply.data)
          if (usedCoords) savePlaceForecast(usedCoords.lat, usedCoords.lon, stored)
          const events = newAlertEventsAtLevel(previous, stored, settings.minSeverity)
          if (events.length && !inQuietHours(Date.now(), settings.quiet)) {
            this.notifyEvents(events, settings.lang)
          }
        })
        .catch((error) => {
          if (error && error.message && error.message !== 'weather request failed' && error.message !== 'no coordinates') {
            saveLastError(error.message)
          }
          // Offline or no position: try again after the retry wait.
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
