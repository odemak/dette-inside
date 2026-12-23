import { expect, test } from 'vitest'
import { defaultRuleset } from '../../rulesets/rulesets'
import { cmd, type GameCommand } from './commands'
import { applyGameCommand } from './apply-command'
import { createGame } from './create-game'
import { replayGame } from './replay'

test('rebuilds the same game and event trace from a command log', () => {
  const seed = 420_042
  const initialGame = createGame(defaultRuleset, seed, 'classic')
  const commands: GameCommand[] = [
    ...initialGame.zones.desk.debts.map((debt): GameCommand => [cmd.moveDebt, debt.id, 'fire']),
    [cmd.endTurn],
  ]
  let game = initialGame
  const events = []

  for (const command of commands) {
    const result = applyGameCommand(game, defaultRuleset, command)

    if (!result.accepted) throw new Error('Expected the recorded command to be accepted.')

    game = result.game
    events.push(result.events)
  }

  const replay = replayGame(defaultRuleset, seed, 'classic', commands)

  expect(replay.accepted).toBe(true)

  if (!replay.accepted) throw new Error('Expected the replay to be accepted.')

  expect(replay.game).toEqual(game)
  expect(replay.steps.map((step) => step.events)).toEqual(events)
})

test('identifies the first invalid command in a replay log', () => {
  const commands: GameCommand[] = [[cmd.endTurn]]
  const replay = replayGame(defaultRuleset, 420_042, 'classic', commands)

  expect(replay.accepted).toBe(false)

  if (replay.accepted) throw new Error('Expected the replay to be rejected.')

  expect(replay.error).toEqual({
    commandIndex: 0,
    command: [cmd.endTurn],
    code: 'desk-not-empty',
  })
  expect(replay.steps).toEqual([])
  expect(replay.game).toEqual(createGame(defaultRuleset, 420_042, 'classic'))
})
