import { cmd, type GameCommand } from './commands'
import { zoneIds, type GameMode, type ZoneId } from './game'
import type { RulesetVersion } from './ruleset'

/** Persisted replay data, not a snapshot of the current game state. */
type SaveBase = {
  /** Changes only when the saved-data schema itself needs a new decoder. */
  format: 1
  id: string
  mode: GameMode
  rulesetVersion: RulesetVersion
  seed: number
  startedAt: string
  commands: GameCommand[]
}

export type ActiveSave = SaveBase & {
  status: 'active'
}

export type FinishedSave = SaveBase & {
  status: 'finished'
  finishedAt: string
}

export type Save = ActiveSave | FinishedSave

const gameModes: readonly GameMode[] = ['classic', 'express']
const versionPattern = /^\d+\.\d+\.\d+$/

/**
 * Checks the shape of untrusted save data (local storage, later the server)
 * and returns it typed, or null. It does not check that the ruleset version
 * is known nor that the commands replay: callers look the ruleset up, then
 * replay.
 */
export function decodeSave(value: unknown): Save | null {
  if (!isRecord(value)) return null

  const { format, id, mode, rulesetVersion, seed, startedAt, status, finishedAt, commands } = value
  const isValidBase =
    format === 1 &&
    typeof id === 'string' &&
    id.length > 0 &&
    gameModes.includes(mode as GameMode) &&
    typeof rulesetVersion === 'string' &&
    versionPattern.test(rulesetVersion) &&
    Number.isInteger(seed) &&
    (seed as number) >= 0 &&
    (seed as number) <= 0xffff_ffff &&
    isTimestamp(startedAt) &&
    Array.isArray(commands) &&
    commands.every(isGameCommand)

  if (!isValidBase) return null
  if (status === 'active' && finishedAt === undefined) return value as ActiveSave
  if (status === 'finished' && isTimestamp(finishedAt)) return value as FinishedSave
  return null
}

function isGameCommand(value: unknown): value is GameCommand {
  if (!Array.isArray(value)) return false

  switch (value[0]) {
    case cmd.moveDebt:
      return (
        value.length === 3 && typeof value[1] === 'string' && zoneIds.includes(value[2] as ZoneId)
      )
    case cmd.setFridgeDoor:
      return value.length === 2 && typeof value[1] === 'boolean'
    case cmd.endTurn:
      return value.length === 1
    default:
      return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** ISO 8601 date and time with a time zone, as written by `toISOString()`; no clock is read. */
const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && timestampPattern.test(value)
}
