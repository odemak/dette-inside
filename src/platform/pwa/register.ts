import { debugLog } from '../debug'

/** Makes the game available offline; the dev server has no service worker. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker
    .register('/service-worker.js')
    .catch((error: unknown) => debugLog('pwa', 'no offline copy', { error }))
}
