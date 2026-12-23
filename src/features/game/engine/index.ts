/**
 * Public entry point of the portable engine. Code outside `engine/` imports
 * only from here, so the client, scripts and future server share one surface.
 */
export { createGame } from './create-game'
export { applyGameCommand, canEndTurn } from './apply-command'
export type { GameCommandError, GameCommandResult } from './apply-command'
export { ceilingRequiredValue, legalMoveDestinations } from './moves'
export { replayGame } from './replay'
export type { GameReplayResult, ReplayStep } from './replay'
export { cmd } from './commands'
export type { GameCommand } from './commands'
export type { GameEvent } from './events'
export { debtTraitForbiddenZone, zoneDebts, zoneIds } from './game'
export type { BurningDebt, Debt, DebtTrait, Game, GameEndReason, GameMode, ZoneId } from './game'
export { zoneCapacity } from './ruleset'
export type { Ruleset, RulesetVersion } from './ruleset'
export { decodeSave } from './save'
export type { ActiveSave, FinishedSave, Save } from './save'
