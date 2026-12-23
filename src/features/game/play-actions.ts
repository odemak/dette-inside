import {
  beginDebtSelection,
  heldDebtId,
  presentGameEvents,
  returnHeldDebt,
  selectedDebtId,
  selectedDebtSource,
} from './director'
import { playGameSound } from './audio/game-sounds'
import { directorState } from './director-state.svelte'
import { debugLog } from '../../platform/debug'
import { cmd, legalMoveDestinations, type ZoneId } from './engine'
import { submitRunCommand } from './run-actions'
import { playState } from './play-state.svelte'
import { runState } from './run-state.svelte'
import { settingsState } from '../settings/settings-state.svelte'
import type { SlotReference } from './scene/slot-layout'

/**
 * Receives the fridge-control intent before it becomes a command. Opening a
 * freezing fridge resets its progress, so it first asks for confirmation
 * unless the player turned that off.
 */
export function requestFridgeDoorToggle() {
  if (isInputBlocked()) return

  if (directorState.isFridgeDoorAnimating) {
    debugLog('play', 'fridge request ignored: door is animating')
    return
  }

  const game = runState.game
  if (!game) {
    debugLog('play', 'fridge request ignored: no active run')
    return
  }

  const { fridge } = game.zones
  if (!fridge.isOpen && fridge.freezeProgress > 0 && settingsState.confirmFridgeOpening) {
    debugLog('play', 'fridge opening needs confirmation', { progress: fridge.freezeProgress })
    playState.isFridgeConfirmationOpen = true
    return
  }

  debugLog('play', 'fridge toggle requested', { isOpen: fridge.isOpen })
  submitFridgeDoor(!fridge.isOpen)
}

/** Opens the fridge after its confirmation; `dontAskAgain` turns the confirmation off. */
export function confirmFridgeOpening(dontAskAgain: boolean) {
  playState.isFridgeConfirmationOpen = false
  if (dontAskAgain) settingsState.confirmFridgeOpening = false
  submitFridgeDoor(true)
}

export function cancelFridgeOpening() {
  playState.isFridgeConfirmationOpen = false
}

function submitFridgeDoor(isOpen: boolean) {
  const result = submitRunCommand([cmd.setFridgeDoor, isOpen])
  if (result?.accepted) presentGameEvents(result.events)
}

/** Turns a source-slot click into the presentation-only selection journey. */
export function requestDebtSelection(source: SlotReference, debtId: string) {
  if (isInputBlocked()) return
  beginDebtSelection(debtId, source)
}

/** Cancels the selection of a held debt, which returns to its slot. */
export function requestSelectionCancel() {
  if (isInputBlocked() || heldDebtId() === null) return

  debugLog('play', 'selection cancelled')
  returnHeldDebt()
}

/**
 * Reads the engine's answer for the selected debt, from the click onwards, so
 * legal zones show while the card is still travelling to the focus position.
 */
export function legalSelectedDebtDestinations(): ZoneId[] {
  const debtId = selectedDebtId()
  const { game, ruleset } = runState
  if (!debtId || !game || !ruleset) return []

  const destinations = legalMoveDestinations(game, ruleset, debtId)
  // A cellar card may also go back to another cellar slot: a visual move only.
  return selectedDebtSource()?.zone === 'cellar' ? [...destinations, 'cellar'] : destinations
}

/**
 * Sends the held debt to an engine-validated target zone, or, for a cellar
 * card, to another cellar slot (presentation only: the engine keeps no slot).
 * Returns whether the move happened, so the scene can remember the exact slot.
 */
export function requestDebtMove(destination: SlotReference): boolean {
  const debtId = heldDebtId()
  if (!debtId) {
    debugLog('play', 'debt move ignored: no held debt', { destination })
    return false
  }

  if (destination.zone === selectedDebtSource()?.zone) {
    debugLog('play', 'held debt moved within its zone', { debtId, destination })
    returnHeldDebt(destination)
    return true
  }

  debugLog('play', 'debt move requested', { debtId, destination })
  const result = submitRunCommand([cmd.moveDebt, debtId, destination.zone])
  if (!result?.accepted) return false

  presentGameEvents(result.events, {
    debtDestinations: new Map([[debtId, destination]]),
  })
  return true
}

/**
 * Ends the player phase and presents the turn update. A held card (from the
 * cellar) first returns to its slot, so the turn never resolves around a
 * selection; a card still travelling to the focus position defers the request.
 */
export function requestTurnEnd() {
  if (isInputBlocked()) return
  if (selectedDebtId() !== null && heldDebtId() === null) {
    debugLog('play', 'turn end ignored: a selection is starting')
    return
  }
  if (heldDebtId() !== null) returnHeldDebt()

  debugLog('play', 'turn end requested')
  const previousGame = runState.game
  const result = submitRunCommand([cmd.endTurn])
  if (!result?.accepted || !previousGame) return
  playGameSound('turn-end')
  presentGameEvents(result.events, { isTurnUpdate: true, previousGame })
}

/** Player input waits while a turn update or a departure is being presented. */
export function isInputBlocked() {
  return directorState.blockingPresentations > 0
}

export function openZoneHelp(zone: ZoneId) {
  playState.helpZone = zone
}

export function closeZoneHelp() {
  playState.helpZone = null
}
