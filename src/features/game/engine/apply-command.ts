import type { Game } from './game'
import type { Ruleset } from './ruleset'
import { cmd, type GameCommand } from './commands'
import type { GameEvent } from './events'
import { hasAvailablePlayerAction } from './game-over'
import { moveDebt, type MoveDebtErrorCode } from './moves'
import { updateTurn } from './update'

/** Lets callers handle invalid player intent without treating it as an engine failure. */
export type GameCommandError = {
  code: 'game-finished' | 'desk-not-empty' | MoveDebtErrorCode
}

export type GameCommandResult =
  | {
      accepted: true
      game: Game
      events: GameEvent[]
    }
  | {
      accepted: false
      game: Game
      error: GameCommandError
    }

/** Whether the end-of-turn command would be accepted; lets the UI disable it. */
export function canEndTurn(game: Game, ruleset: Ruleset): boolean {
  return (
    game.status === 'active' &&
    (!ruleset.turn.requiresEmptyDeskToEnd || game.zones.desk.debts.length === 0)
  )
}

/** Applies one replayable input and reports only the state changes visible to callers. */
export function applyGameCommand(
  game: Game,
  ruleset: Ruleset,
  command: GameCommand,
): GameCommandResult {
  if (game.status === 'finished') {
    return { accepted: false, game, error: { code: 'game-finished' } }
  }

  switch (command[0]) {
    case cmd.moveDebt: {
      const result = moveDebt(game, ruleset, command[1], command[2])

      return result.accepted
        ? finishBlockedGame(result.game, ruleset, result.events)
        : { accepted: false, game, error: { code: result.code } }
    }

    case cmd.setFridgeDoor: {
      const result = setFridgeDoor(game, command[1])

      return result.accepted ? finishBlockedGame(result.game, ruleset, result.events) : result
    }

    case cmd.endTurn: {
      if (!canEndTurn(game, ruleset)) {
        return { accepted: false, game, error: { code: 'desk-not-empty' } }
      }

      const result = updateTurn(game, ruleset)

      if (result.isFinal) {
        return {
          accepted: true,
          game: { ...result.game, status: 'finished', endReason: 'turn-limit' },
          events: [...result.events, { type: 'game-ended', reason: 'turn-limit' }],
        }
      }

      return finishBlockedGame(result.game, ruleset, result.events)
    }
  }
}

function finishBlockedGame(game: Game, ruleset: Ruleset, events: GameEvent[]): GameCommandResult {
  if (hasAvailablePlayerAction(game, ruleset)) {
    return { accepted: true, game, events }
  }

  return {
    accepted: true,
    game: { ...game, status: 'finished', endReason: 'blocked' },
    events: [...events, { type: 'game-ended', reason: 'blocked' }],
  }
}

function setFridgeDoor(game: Game, isOpen: boolean): GameCommandResult {
  if (game.zones.fridge.isOpen === isOpen) {
    return { accepted: true, game, events: [] }
  }

  return {
    accepted: true,
    game: {
      ...game,
      zones: {
        ...game.zones,
        fridge: {
          ...game.zones.fridge,
          isOpen,
          freezeProgress: isOpen ? 0 : game.zones.fridge.freezeProgress,
        },
      },
    },
    events: [{ type: 'fridge-door-set', isOpen }],
  }
}
