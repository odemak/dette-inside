import type { Game, GameMode } from './game'
import type { Ruleset } from './ruleset'
import type { GameCommand } from './commands'
import { applyGameCommand, type GameCommandError } from './apply-command'
import { createGame } from './create-game'
import type { GameEvent } from './events'

export type ReplayStep = {
  command: GameCommand
  events: GameEvent[]
}

export type GameReplayResult =
  | {
      accepted: true
      game: Game
      steps: ReplayStep[]
    }
  | {
      accepted: false
      game: Game
      steps: ReplayStep[]
      error: {
        commandIndex: number
        command: GameCommand
        code: GameCommandError['code']
      }
    }

/** Rebuilds a game from its seed and accepted command log. */
export function replayGame(
  ruleset: Ruleset,
  seed: number,
  mode: GameMode,
  commands: GameCommand[],
): GameReplayResult {
  let game = createGame(ruleset, seed, mode)
  const steps: ReplayStep[] = []

  for (const [commandIndex, command] of commands.entries()) {
    const result = applyGameCommand(game, ruleset, command)

    if (!result.accepted) {
      return {
        accepted: false,
        game,
        steps,
        error: { commandIndex, command, code: result.error.code },
      }
    }

    game = result.game
    steps.push({ command, events: result.events })
  }

  return { accepted: true, game, steps }
}
