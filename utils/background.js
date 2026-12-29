// Start, stop and check the background warning service.
// The service runs on the watch after the app is closed, asks the phone for a
// new forecast and shows a notification for a new weather warning.
import { start, stop, getAllAppServices } from '@zos/app-service'
import { queryPermission, requestPermission } from '@zos/app'
import { loadSettings } from './settings'

export const ALERTS_SERVICE = 'app-service/alerts'
const BG_PERMISSION = 'device:os.bg_service'

function permissionState() {
  try {
    const answer = queryPermission({ permissions: [BG_PERMISSION] })
    return Array.isArray(answer) && answer.length ? Number(answer[0]) : 1
  } catch (error) {
    return 1
  }
}

export function alertsRunning() {
  try {
    const list = getAllAppServices()
    return Array.isArray(list) && list.indexOf(ALERTS_SERVICE) >= 0
  } catch (error) {
    return false
  }
}

function startService(callback) {
  if (alertsRunning()) {
    callback(true)
    return
  }
  let settled = false
  const finish = (ok) => {
    if (settled) return
    settled = true
    callback(ok === true)
  }
  try {
    const result = start({
      file: ALERTS_SERVICE,
      complete_func: (info) => finish(Boolean(info && info.result)),
    })
    if (result === false || (typeof result === 'number' && result !== 0)) finish(false)
  } catch (error) {
    finish(false)
  }
}

/** Ask for the background permission, then start the warning service. */
export function enableAlerts(callback) {
  const done = (ok) => callback(ok === true)
  const state = permissionState()
  if (state === 2) {
    startService(done)
    return
  }
  if (state !== 0) {
    done(false)
    return
  }
  let settled = false
  const finish = (ok) => {
    if (settled) return
    settled = true
    if (ok) startService(done)
    else done(false)
  }
  try {
    const result = requestPermission({
      permissions: [BG_PERMISSION],
      callback: (answer) => finish(Array.isArray(answer) && Number(answer[0]) === 2),
    })
    if (result === 2) finish(true)
    else if (result !== 0) finish(false)
  } catch (error) {
    finish(false)
  }
}

export function stopAlerts() {
  try {
    if (!alertsRunning()) return
    stop({ file: ALERTS_SERVICE, complete_func: () => {} })
  } catch (error) {
    // Service is not running or cannot be stopped here.
  }
}

/** Start the service with no prompt when the setting is on and permission exists. */
export function ensureAlerts() {
  const settings = loadSettings()
  if (!settings.alerts) return
  if (permissionState() !== 2) return
  if (alertsRunning()) return
  startService(() => {})
}
