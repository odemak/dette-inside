import { describeIosBrowser } from './ios-browser'

/**
 * Fullscreen for the whole page. Browsers on iPhone keep it for videos: there,
 * only the app added to the home screen fills the screen.
 */
export const isInstalledApp =
  matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true)

/** The browser and system to name when only the home screen gives fullscreen, or else null. */
export const homeScreenOnly = document.fullscreenEnabled
  ? null
  : describeIosBrowser(navigator.userAgent)

/** Nothing to offer in the installed app, or where neither way exists. */
export const isFullscreenOffered =
  !isInstalledApp && (document.fullscreenEnabled || homeScreenOnly !== null)

export const fullscreenState = $state({ isOn: false })

document.addEventListener('fullscreenchange', () => {
  fullscreenState.isOn = document.fullscreenElement !== null
})

export async function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    // Both missing from TypeScript's types. Chromium only: Escape stays the game's
    // key, and leaves fullscreen when held down.
    const { keyboard } = navigator as Navigator & {
      keyboard?: { lock?: (keys: string[]) => Promise<void> }
    }
    await keyboard?.lock?.(['Escape'])
    // Android only, and only in fullscreen.
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape') => Promise<void>
    }
    await orientation.lock?.('landscape')
  } catch {
    // Refused by the browser: the game stays as it is.
  }
}
