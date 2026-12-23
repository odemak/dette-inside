import type { ActiveSave, Game, GameMode, Ruleset } from './engine'

/**
 * Mode chosen on the shell. The daily challenge (an express game on a
 * server-issued seed) is listed but cannot start yet.
 */
export type RunMode = GameMode | 'daily'

/** A run that can be resumed: its save, the exact ruleset and the replayed game. */
export type SavedRun = {
  save: ActiveSave
  ruleset: Ruleset
  game: Game
}

/** Client-owned context around the deterministic game currently being played. */
export const runState = $state({
  game: null as Game | null,
  ruleset: null as Ruleset | null,
  /** Save of the open run, rewritten after each accepted command. */
  save: null as ActiveSave | null,
  /** The stored run offered on the shell; while set, no new run can start. */
  savedRun: null as SavedRun | null,
  mode: 'classic' as RunMode,
})
