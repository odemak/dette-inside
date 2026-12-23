import { debugLog } from '../../platform/debug'
import { recordRunEnd, recordRunStart } from '../stats/stats-api'
import { defaultRuleset, findRuleset } from '../rulesets/rulesets'
import {
  applyGameCommand,
  createGame,
  replayGame,
  type ActiveSave,
  type GameCommand,
  type GameCommandResult,
} from './engine'
import { runState, type RunMode } from './run-state.svelte'
import { clearActiveSave, readActiveSave, writeActiveSave } from './save-storage'
import { startTutorial, stopTutorial } from './tutorial/tutorial-actions'

/** The mode is locked to the saved run's while one can be resumed. */
export function setRunMode(mode: RunMode) {
  if (runState.savedRun === null) runState.mode = mode
}

/** Whether the selected mode can start a run; the daily challenge needs the server. */
export function canStartRun(): boolean {
  return runState.savedRun === null && runState.mode !== 'daily'
}

/**
 * Rebuilds the stored run, if any, so the shell can offer to resume it. A save
 * that no longer decodes, names an unknown ruleset or fails to replay is
 * discarded.
 */
export function loadSavedRun() {
  const save = readActiveSave()
  if (save === null) return

  const ruleset = findRuleset(save.rulesetVersion)
  const replay = ruleset && replayGame(ruleset, save.seed, save.mode, save.commands)

  if (!ruleset || !replay?.accepted || replay.game.status !== 'active') {
    debugLog('run', 'saved run discarded', { save })
    clearActiveSave()
    return
  }

  runState.savedRun = { save, ruleset, game: replay.game }
  runState.mode = save.mode
  debugLog('run', 'saved run loaded', { turn: replay.game.turn, mode: save.mode })
}

/** Starts a game in the selected mode; returns false when that mode cannot start. */
export function startRun(): boolean {
  const { mode } = runState
  if (!canStartRun() || mode === 'daily') return false

  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  const save: ActiveSave = {
    format: 1,
    id: newSaveId(),
    mode,
    rulesetVersion: defaultRuleset.version,
    seed,
    startedAt: new Date().toISOString(),
    status: 'active',
    commands: [],
  }
  runState.game = createGame(defaultRuleset, seed, mode)
  runState.ruleset = defaultRuleset
  runState.save = save
  writeActiveSave(save)
  startTutorial()
  recordRunStart(mode)
  debugLog('run', 'started', { seed, mode })
  return true
}

/**
 * A random save id. `crypto.randomUUID` exists only in a secure context
 * (https or localhost), not when testing on a phone over the local network.
 */
function newSaveId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return [...crypto.getRandomValues(new Uint32Array(4))]
    .map((part) => part.toString(16).padStart(8, '0'))
    .join('')
}

/** Reopens the saved run; returns false when there is none. */
export function resumeRun(): boolean {
  const { savedRun } = runState
  if (savedRun === null) return false

  runState.game = savedRun.game
  runState.ruleset = savedRun.ruleset
  runState.save = savedRun.save
  runState.savedRun = null
  debugLog('run', 'resumed', { turn: savedRun.game.turn })
  return true
}

/** Deletes the saved run offered on the shell, so a new one can start. */
export function discardSavedRun() {
  if (runState.savedRun) recordRunEnd(runState.savedRun.save, true)
  clearActiveSave()
  runState.savedRun = null
  debugLog('run', 'saved run discarded by the player')
}

/** Closes the open run; an unfinished one stays saved and offered on the shell. */
export function endRun() {
  const { game, ruleset, save } = runState
  runState.savedRun = game?.status === 'active' && ruleset && save ? { save, ruleset, game } : null
  closeRun()
  debugLog('run', 'ended')
}

/** Closes the open run and deletes its save. */
export function abandonRun() {
  if (runState.save) recordRunEnd(runState.save, true)
  clearActiveSave()
  runState.savedRun = null
  closeRun()
  debugLog('run', 'abandoned')
}

function closeRun() {
  stopTutorial()
  runState.game = null
  runState.ruleset = null
  runState.save = null
}

/**
 * Records an accepted command in the save. A finished run is not kept during
 * the beta; from V1 it waits locally for the server (decision 006).
 */
function recordCommand(command: GameCommand) {
  if (runState.save === null || runState.game === null) return

  runState.save = { ...runState.save, commands: [...runState.save.commands, command] }
  if (runState.game.status === 'finished') {
    clearActiveSave()
    recordRunEnd(runState.save, false)
  } else writeActiveSave(runState.save)
}

/**
 * Commits accepted engine results before their presentation begins. Callers
 * retain the ordered events for feature-local animation and audio handling.
 */
export function submitRunCommand(command: GameCommand): GameCommandResult | null {
  if (!runState.game || !runState.ruleset) {
    debugLog('engine', 'command ignored: no active run', { command })
    return null
  }

  debugLog('engine', 'command received', { command })
  const result = applyGameCommand(runState.game, runState.ruleset, command)
  if (result.accepted) {
    runState.game = result.game
    recordCommand(command)
  }

  debugLog(
    'engine',
    result.accepted ? 'command accepted' : 'command rejected',
    result.accepted
      ? { command, events: result.events, turn: result.game.turn, score: result.game.score }
      : { command, error: result.error },
  )

  return result
}
