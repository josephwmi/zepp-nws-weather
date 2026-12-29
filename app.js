import { BaseApp } from '@zeppos/zml/base/base-app'
import { appPlugin as globalPlugin } from '@zeppos/zml/3.0/module/global/plugin/app'
import { appPlugin as messagingApp } from '@zeppos/zml/3.0/module/messaging/plugin/app'
import { getAllAppServices } from '@zos/app-service'
import { setStatusBarVisible } from '@zos/ui'

// Keep the phone connection open when the app page closes while the warning
// service runs. The service sends phone requests through this connection, so
// closing it would leave the service unable to get a forecast in the background.
function appMessaging() {
  const hooks = messagingApp()
  const disconnect = hooks.onDestroy
  hooks.onDestroy = function (...args) {
    let keep = false
    try {
      keep = getAllAppServices().indexOf('app-service/alerts') >= 0
    } catch (error) {
      keep = false
    }
    if (keep) return
    return disconnect.apply(this, args)
  }
  return hooks
}

// The pages include the ZML file transfer page plugin, but this app sends no
// files. Give that plugin the one object it expects.
function noFileTransfer() {
  return {
    onCreate() {
      this.globalData.fileTransferLib = {
        onFile() {},
        offFile() {},
        sendFile() {
          throw new Error('File transfer is not available')
        },
      }
    },
  }
}

BaseApp.use(globalPlugin).use(appMessaging).use(noFileTransfer)

App(
  BaseApp({
    globalData: {},
    onCreate() {
      // Square screens add a status bar with the app name. The pages use that
      // space for the place name and the title lines.
      try {
        setStatusBarVisible(false)
      } catch (error) {
        // Not a square screen, or the system has no status bar.
      }
    },
    onDestroy() {},
  }),
)
