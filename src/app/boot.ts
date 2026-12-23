import { showShell } from './app-actions'
import { prepareSounds } from './app-sounds'
import { prepareZoomBitmaps } from './zoom-bitmaps'
import { prepareFireplaceFilm } from '../features/game/scene/fireplace-film'
import { prepareZoneLightImages } from '../features/game/scene/zone-light-images'
import { recordOpening } from '../features/stats/stats-api'
import { isInstalledApp } from '../platform/pwa/fullscreen.svelte'
import { registerServiceWorker } from '../platform/pwa/register'

/**
 * Work strictly needed before the interface shows, run behind the loading
 * screen. Each task handles its own failure: the app starts anyway.
 */
const bootTasks: (() => Promise<void>)[] = [
  prepareZoomBitmaps,
  prepareZoneLightImages,
  prepareFireplaceFilm,
  prepareSounds,
]

export async function boot() {
  await Promise.all(bootTasks.map((task) => task()))
  showShell()
  registerServiceWorker()
  recordOpening(isInstalledApp)
}
