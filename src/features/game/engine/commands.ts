import type { ZoneId } from './game'

/** Stable compact codes used by the command log stored in every save. */
export const cmd = Object.freeze({
  moveDebt: 'm',
  setFridgeDoor: 'f',
  endTurn: 'e',
} as const)

/** Compact engine inputs persisted in each replay log. */
export type GameCommand =
  | [typeof cmd.moveDebt, debtId: string, destination: ZoneId]
  | [typeof cmd.setFridgeDoor, isOpen: boolean]
  | [typeof cmd.endTurn]
