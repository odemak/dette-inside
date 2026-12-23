import { homeScreenOnly, toggleFullscreen } from '../platform/pwa/fullscreen.svelte'
import { resetAuthFlow } from '../features/auth/auth-actions'
import {
  abandonRun,
  discardSavedRun,
  endRun,
  resumeRun,
  startRun,
} from '../features/game/run-actions'
import { selectedDebtId } from '../features/game/director'
import {
  cancelFridgeOpening,
  closeZoneHelp,
  isInputBlocked,
  requestSelectionCancel,
} from '../features/game/play-actions'
import { playState } from '../features/game/play-state.svelte'
import { advanceTutorial } from '../features/game/tutorial/tutorial-actions'
import { tutorialState } from '../features/game/tutorial/tutorial-state.svelte'
import { runState } from '../features/game/run-state.svelte'
import { appState, type ModalName, type ModalSize } from './app-state.svelte'

/** Starts a new run, then plays the shell-to-play transition. */
export function startPlay() {
  if (startRun()) beginPlayTransition()
}

/** Reopens the saved run with the same transition as a new one. */
export function resumePlay() {
  if (resumeRun()) beginPlayTransition()
}

/** Returns to the shell; an unfinished run stays saved and can be resumed. */
export function leavePlay() {
  closePauseMenu()
  endRun()
  showShell()
}

/** Starts a new run in the same mode right on the play screen, without the shell transition. */
export function replayPlay() {
  startRun()
}

export function askAbandon() {
  appState.isAbandonConfirmOpen = true
}

export function cancelAbandon() {
  appState.isAbandonConfirmOpen = false
}

/** Gives up the run, deletes its save and returns to the shell. */
export function abandonPlay() {
  appState.isAbandonConfirmOpen = false
  closePauseMenu()
  abandonRun()
  showShell()
}

/** During a run, settings go through the pause menu; elsewhere they open directly. */
export function openSettings() {
  if (appState.screen === 'play' && runState.game?.status === 'active') openPauseMenu()
  else openModal('settings')
}

export function askSaveDeletion() {
  appState.isSaveDeletionConfirmOpen = true
}

export function cancelSaveDeletion() {
  appState.isSaveDeletionConfirmOpen = false
}

/** Deletes the saved run; the shell then offers the mode choice again. */
export function confirmSaveDeletion() {
  appState.isSaveDeletionConfirmOpen = false
  discardSavedRun()
}

export function openPauseMenu() {
  appState.isPauseMenuOpen = true
}

export function closePauseMenu() {
  appState.isPauseMenuOpen = false
}

/** Opens the authentication modal at the step matching the session. */
export function openAuth() {
  resetAuthFlow()
  openModal('auth', 'small')
}

export function showShell() {
  appState.sceneTransition = null
  appState.screen = 'shell'
}

export function beginPlayTransition() {
  appState.screen = 'play'
  appState.sceneTransition = 'shell-to-play'
}

export function completePlayTransition() {
  appState.sceneTransition = null
}

export function openModal(name: ModalName, size: ModalSize = 'large') {
  appState.modal = { name, size }
}

export function closeModal() {
  appState.modal = null
}

/** Goes fullscreen and back, or explains the home screen where that is the only way. */
export function requestFullscreen() {
  if (homeScreenOnly) appState.isHomeScreenHelpOpen = true
  else void toggleFullscreen()
}

export function closeHomeScreenHelp() {
  appState.isHomeScreenHelpOpen = false
}

/** The tutorial step on screen: it waits for the scene entrance and the opening deal. */
export function shownTutorialStep() {
  return runState.game && !appState.sceneTransition && !isInputBlocked() ? tutorialState.step : null
}

/**
 * Escape, from the most local layer out: a selected card is put back, then
 * the topmost dialog closes; with nothing open during a run, it lets go of the
 * slot focused from the keyboard, so Enter can end the turn, or else opens the
 * pause menu.
 */
export function handleEscape() {
  if (appState.hasFailed) return
  if (selectedDebtId() !== null) requestSelectionCancel()
  else if (appState.isHomeScreenHelpOpen) closeHomeScreenHelp()
  else if (appState.modal) closeModal()
  else if (appState.isSaveDeletionConfirmOpen) cancelSaveDeletion()
  else if (appState.isAbandonConfirmOpen) cancelAbandon()
  else if (shownTutorialStep()) advanceTutorial()
  else if (playState.helpZone) closeZoneHelp()
  else if (playState.isFridgeConfirmationOpen) cancelFridgeOpening()
  else if (appState.isPauseMenuOpen) closePauseMenu()
  else if (appState.screen === 'play' && runState.game?.status === 'active') {
    const focusedSlot = document.querySelector<HTMLElement>(
      ".debt-slot:focus-visible:not([aria-disabled='true'])",
    )
    if (focusedSlot) focusedSlot.blur()
    else openPauseMenu()
  }
}
