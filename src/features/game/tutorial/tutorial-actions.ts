import { settingsState } from '../../settings/settings-state.svelte'
import { playState } from '../play-state.svelte'
import { tutorialState } from './tutorial-state.svelte'

/** A new run, whatever its mode, is guided while the tutorial setting is on. */
export function startTutorial() {
  tutorialState.step = settingsState.showTutorial ? 'welcome' : null
}

/**
 * Shows the next dialog; the help one also shows the zones' "?" buttons it
 * points to. After the last one, the tutorial ends and its setting turns off.
 */
export function advanceTutorial() {
  if (tutorialState.step === 'welcome') {
    tutorialState.step = 'help'
    playState.isZoneHelpShown = true
    return
  }
  tutorialState.step = null
  settingsState.showTutorial = false
}

export function stopTutorial() {
  tutorialState.step = null
}
