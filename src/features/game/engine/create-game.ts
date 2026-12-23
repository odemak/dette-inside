import type { Game, GameMode } from './game'
import type { Ruleset } from './ruleset'
import { hasAvailablePlayerAction } from './game-over'
import { dealDebts } from './update'

/** Starts turn one after dealing its initial debts, ready for player commands. */
export function createGame(ruleset: Ruleset, seed: number, mode: GameMode): Game {
  const deal = dealDebts(ruleset, mode, 1, seed, 1)

  const game: Game = {
    status: 'active',
    endReason: null,
    mode,
    seed,
    randomState: deal.randomState,
    turn: 1,
    score: 0,
    nextDebtId: deal.nextDebtId,
    zones: {
      desk: { debts: deal.debts },
      fire: { debts: [] },
      fridge: { debts: [], isOpen: false, freezeProgress: 0 },
      ceiling: { debts: [] },
      cellar: { debts: [] },
    },
  }

  return hasAvailablePlayerAction(game, ruleset)
    ? game
    : { ...game, status: 'finished', endReason: 'blocked' }
}
