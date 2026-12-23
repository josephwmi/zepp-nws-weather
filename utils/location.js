// Location flow for the main page: GPS permission wait, GPS active wait,
// approximate fallback and source line refresh. No imports on purpose, so
// tools/test.mjs can load it in Node.

// Wait this long for a GPS fix before the GPS status is checked.
export const GPS_WAIT_MS = 30000
// While the sensor is still positioning, check again after this time. The
// approximate position is not used while GPS is active.
export const GPS_RECHECK_MS = 30000
// An approximate position or saved IP answer older than this is asked again.
export const APPROX_MAX_AGE_MS = 6 * 60 * 60 * 1000

/** Decimal degrees from a number or from a DMS object that some firmware sends. */
export function decimalOf(value) {
  if (typeof value === 'number') return value
  if (!value || typeof value !== 'object') return NaN
  const dd = Number(value.degrees) + Number(value.minutes || 0) / 60 + Number(value.seconds || 0) / 3600
  if (!isFinite(dd)) return NaN
  return /^[SW]$/i.test(String(value.direction || '')) ? -dd : dd
}

/** True for a latitude and longitude pair that can be used. */
export function validPoint(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false
  if (!isFinite(lat) || !isFinite(lon)) return false
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return false
  return !(lat === 0 && lon === 0)
}

/** True when a saved approximate answer can be used again. */
export function cacheIsFresh(cache, now) {
  if (!cache || typeof cache !== 'object') return false
  if (!validPoint(Number(cache.lat), Number(cache.lon))) return false
  const at = Number(cache.at) || 0
  const age = Number(now) - at
  return at > 0 && age >= 0 && age < APPROX_MAX_AGE_MS
}

/** GPS sensor status: 'A' means positioning is in progress; 'V' is invalid. */
export function gpsWaitAction(status) {
  return status === 'A' ? 'wait' : 'fallback'
}

/** A real fix replaces the old position when there is none, an approximate one, or it moved. */
export function fixReplaces(prev, lat, lon) {
  if (!prev) return true
  if (prev.approx) return true
  return Math.abs(prev.lat - lat) > 0.02 || Math.abs(prev.lon - lon) > 0.02
}

/** True when an approximate position is old enough to ask again. */
export function approxNeedsRefresh(coords, now) {
  if (!coords || coords.approx !== true) return false
  return Number(now) - Number(coords.at || 0) >= APPROX_MAX_AGE_MS
}

/**
 * Controls the GPS wait timer and the approximate fallback decisions.
 * The page gives the sensor status and the request callbacks; this module
 * holds the timing and decision logic, so tools/test.mjs can test it in Node.
 */
export function createLocationFlow(options) {
  const opts = options || {}
  const now = opts.now || (() => Date.now())
  const schedule = opts.schedule || ((fn, ms) => setTimeout(fn, ms))
  const cancel = opts.cancel || ((id) => clearTimeout(id))
  const gpsStatus = opts.gpsStatus || (() => 'V')
  const getCoords = opts.getCoords || (() => null)
  const requestApprox = opts.requestApprox || (() => false)
  const onGpsFix = opts.onGpsFix || (() => {})
  const onDone = opts.onDone || (() => {})
  let timer = null
  let gotGps = false
  let destroyed = false

  const active = () => gpsWaitAction(gpsStatus()) === 'wait'

  function stopTimer() {
    if (timer === null) return
    cancel(timer)
    timer = null
  }

  function scheduleCheck(delay) {
    stopTimer()
    timer = schedule(() => {
      timer = null
      waitDone()
    }, delay)
  }

  function maybeApprox() {
    if (destroyed || gotGps || active()) return false
    const coords = getCoords()
    if (coords && coords.approx !== true) return false
    if (coords && !approxNeedsRefresh(coords, now())) return false
    return requestApprox(false, false) !== false
  }

  function waitDone() {
    if (destroyed || gotGps) return
    if (gpsWaitAction(gpsStatus()) === 'wait') {
      scheduleCheck(GPS_RECHECK_MS)
      return
    }
    stopTimer()
    if (!maybeApprox()) onDone()
  }

  return {
    // Start the wait for a GPS fix. The first check is GPS_WAIT_MS later.
    start() {
      if (destroyed || gotGps) return
      scheduleCheck(GPS_WAIT_MS)
    },
    // Called when the GPS sensor gives a valid fix.
    gpsFix(lat, lon) {
      gotGps = true
      stopTimer()
      const prev = getCoords()
      onGpsFix(lat, lon, fixReplaces(prev, lat, lon))
    },
    // Called when the GPS sensor cannot be used. Ask for the approximate
    // position at once.
    gpsUnavailable() {
      stopTimer()
      const started = requestApprox(false, false) !== false
      if (!started) onDone()
      return started
    },
    // A source line tap or long press. Returns true when the fallback handles
    // the refresh; `keepApprox` is true after a fresh position is saved.
    tap(keepApprox) {
      if (destroyed) return false
      const coords = getCoords()
      if (!coords) return requestApprox(false, true) !== false
      if (keepApprox || coords.approx !== true || active()) return false
      requestApprox(true, true)
      return true
    },
    // Check for an old approximate position, for example on resume.
    refreshApprox() {
      return maybeApprox()
    },
    // True while the GPS sensor is actively positioning.
    active,
    stop() {
      destroyed = true
      stopTimer()
    },
  }
}
