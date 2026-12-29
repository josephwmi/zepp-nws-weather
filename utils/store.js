// Shared key-value store. Pages use the global localStorage. The background
// service and the widget call refreshStore() before reading or writing so they
// start from the newest saved state.
import { localStorage, LocalStorage } from '@zos/storage'

let store = localStorage

export function getStore() {
  return store
}

export function setStore(next) {
  store = next
}

export function refreshStore() {
  store = new LocalStorage()
}
