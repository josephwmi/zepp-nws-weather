import { BaseApp } from '@zeppos/zml/base-app'
import { setStatusBarVisible } from '@zos/ui'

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
  })
)
