import type { Game, ZoneId } from './game'
import type { Ruleset } from './ruleset'
import { moveDebt } from './moves'

/** Checks immediate productive actions without predicting future player choices. */
export function hasAvailablePlayerAction(game: Game, ruleset: Ruleset): boolean {
  if (game.status !== 'active') return false

  if (!ruleset.turn.requiresEmptyDeskToEnd || game.zones.desk.debts.length === 0) {
    return true
  }

  if (hasAvailableMove(game, ruleset)) return true

  if (!game.zones.fridge.isOpen && game.zones.fridge.debts.length < ruleset.zones.fridge.capacity) {
    const gameWithOpenFridge: Game = {
      ...game,
      zones: {
        ...game.zones,
        fridge: { ...game.zones.fridge, isOpen: true, freezeProgress: 0 },
      },
    }

    return hasAvailableMove(gameWithOpenFridge, ruleset, 'fridge')
  }

  return false
}

function hasAvailableMove(game: Game, ruleset: Ruleset, destination?: ZoneId): boolean {
  for (const source of ['desk', 'cellar'] as const) {
    const debts = game.zones[source].debts

    for (const debt of debts) {
      for (const allowedDestination of ruleset.moves[source]) {
        if (destination !== undefined && allowedDestination !== destination) continue

        if (moveDebt(game, ruleset, debt.id, allowedDestination).accepted) return true
      }
    }
  }

  return false
}
