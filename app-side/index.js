import { BaseSideService } from '@zeppos/zml/base-side'
import { fetchApproxLocation, fetchForecast } from './forecast'

AppSideService(
  BaseSideService({
    onInit() {},

    async onRequest(req, res) {
      // `this.fetch` is the ZML HTTP helper in the side service. It returns
      // { status, statusText, headers, body } and throws on network errors.
      const getJson = async (url, headers) => {
        const response = await this.fetch({ url, method: 'GET', headers: headers || {}, timeout: 9000 })
        const body = typeof response.body === 'string' ? JSON.parse(response.body) : response.body
        const status = response.status || (body && body.status) || 200
        if (status >= 400) {
          const title = body && body.title ? ` ${body.title}` : ''
          throw new Error(`HTTP ${status}${title}`)
        }
        if (!body) throw new Error('empty response')
        return body
      }

      if (req && req.method === 'LOCATION_APPROX') {
        try {
          const location = await fetchApproxLocation(getJson)
          if (!location) {
            res(null, { ok: false, error: 'no approximate location' })
            return
          }
          res(null, { ok: true, data: location })
        } catch (error) {
          res(null, { ok: false, error: (error && error.message) || 'location service failed' })
        }
        return
      }

      if (!req || req.method !== 'WEATHER_GET') {
        res(null, { ok: false, error: 'unknown method' })
        return
      }

      const params = req.params || {}
      const lat = Number(params.lat)
      const lon = Number(params.lon)
      if (!isFinite(lat) || !isFinite(lon)) {
        res(null, { ok: false, error: 'bad coordinates' })
        return
      }

      try {
        const data = await fetchForecast(getJson, lat, lon)
        res(null, { ok: true, data })
      } catch (error) {
        res(null, { ok: false, error: (error && error.message) || 'weather service failed' })
      }
    },

    onCall() {},
    onRun() {},
    onDestroy() {},
  })
)
