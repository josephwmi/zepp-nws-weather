import { BaseSideService } from '@zeppos/zml/base-side'
import { fetchApproxLocation, fetchForecast, searchCities } from './forecast'

// One network try can wait this long. A failed try is repeated once.
const REQUEST_TIMEOUT_MS = 8000
const MAX_TRIES = 2

AppSideService(
  BaseSideService({
    onInit() {},

    async onRequest(req, res) {
      // `this.fetch` is the ZML HTTP helper in the side service. It returns
      // { status, statusText, headers, body } and throws on network errors.
      const fetchOnce = (url, headers) =>
        this.fetch({ url, method: 'GET', headers: headers || {}, timeout: REQUEST_TIMEOUT_MS })

      // One retry for timeouts, network errors and server errors (5xx). A
      // client error (4xx, except 429) is not repeated.
      const getJson = async (url, headers) => {
        let lastError = null
        for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
          try {
            return await parseJson(await fetchOnce(url, headers), url)
          } catch (error) {
            lastError = error
            const message = String((error && error.message) || error || '')
            if (/^HTTP 4\d\d(\s|$)/.test(message) && !/^HTTP 429/.test(message)) break
          }
        }
        throw lastError || new Error('request failed')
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
          res(null, { ok: false, error: errorText(error, 'location service failed') })
        }
        return
      }

      if (req && req.method === 'GEOCODE_SEARCH') {
        const params = req.params || {}
        try {
          const results = await searchCities(getJson, params.query, String(params.lang || 'en'))
          res(null, { ok: true, data: { results } })
        } catch (error) {
          res(null, { ok: false, error: errorText(error, 'search failed') })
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
        res(null, { ok: false, error: errorText(error, 'weather service failed') })
      }
    },

    onCall() {},
    onRun() {},
    onDestroy() {},
  })
)

async function parseJson(response, url) {
  const responseStatus = Number(response.status) || 0
  const contentType = headerOf(response.headers, 'content-type')
  let body = response.body

  if (typeof body === 'string') {
    const type = contentType.toLowerCase()
    // A non-JSON answer, for example an HTML error page, is a service
    // failure. Do not try to parse it as JSON.
    if (type && type.indexOf('json') < 0) {
      throw new Error(responseStatus >= 400 ? `HTTP ${responseStatus}` : `not JSON (${type})`)
    }
    const trimmed = body.replace(/^\uFEFF/, '').trim()
    if (!type && trimmed.charAt(0) !== '{' && trimmed.charAt(0) !== '[') {
      throw new Error(responseStatus >= 400 ? `HTTP ${responseStatus}` : 'not JSON')
    }
    try {
      body = JSON.parse(trimmed)
    } catch (error) {
      throw new Error(responseStatus >= 400 ? `HTTP ${responseStatus}` : 'not JSON')
    }
  }

  const status = responseStatus || Number(body && body.status) || 200
  if (status >= 400) {
    const title = body && body.title ? ` ${body.title}` : ''
    throw new Error(`HTTP ${status}${title}`)
  }
  if (!body) throw new Error('empty response')
  return body
}

function errorText(error, fallback) {
  const message = error && error.message ? String(error.message).trim() : ''
  if (message) return message
  const text = error ? String(error).trim() : ''
  if (text && text !== '[object Object]') return text
  return `${fallback}: timeout or no network`
}

// Header value without regard to the key case. ZML headers can hold a string or
// a list of strings.
function headerOf(headers, name) {
  if (!headers || typeof headers !== 'object') return ''
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name)
  const value = key ? headers[key] : ''
  if (Array.isArray(value)) return value.length ? String(value[0]) : ''
  return value === undefined || value === null ? '' : String(value)
}
