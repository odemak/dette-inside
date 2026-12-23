import { expect, test } from 'vitest'
import { defaultRuleset } from '../../rulesets/rulesets'
import { cmd, type GameCommand } from './commands'
import { applyGameCommand } from './apply-command'
import { createGame } from './create-game'
import type { Game } from './game'
import { replayGame } from './replay'
import type { Ruleset } from './ruleset'

const seed = 420_042

/** Only value-1 debts, so moving a whole deal to the fire burns it in one turn. */
const oneTurnRuleset: Ruleset = {
  ...defaultRuleset,
  debt: { ...defaultRuleset.debt, values: [1], distribution: [{ fromTurn: 1, weights: [1] }] },
  modes: { express: { turns: 1 } },
}

function burnWholeDeal(game: Game): GameCommand[] {
  return [
    ...game.zones.desk.debts.map((debt): GameCommand => [cmd.moveDebt, debt.id, 'fire']),
    [cmd.endTurn],
  ]
}

function play(game: Game, ruleset: Ruleset, commands: GameCommand[]): Game {
  return commands.reduce((current, command) => {
    const result = applyGameCommand(current, ruleset, command)
    if (!result.accepted) throw new Error(`Expected ${JSON.stringify(command)} to be accepted.`)
    return result.game
  }, game)
}

test('deals the last value and trait distributions from turn one', () => {
  const ruleset: Ruleset = {
    ...defaultRuleset,
    debt: {
      values: [1, 2],
      distribution: [
        { fromTurn: 1, weights: [1, 0] },
        { fromTurn: 50, weights: [0, 1] },
      ],
      traits: [
        { fromTurn: 1, rate: 0, weights: {} },
        { fromTurn: 50, rate: 1, weights: { urgent: 1 } },
      ],
    },
  }

  expect(createGame(ruleset, seed, 'classic').zones.desk.debts).toEqual([
    { id: 'd1', value: 1 },
    { id: 'd2', value: 1 },
    { id: 'd3', value: 1 },
  ])
  expect(createGame(ruleset, seed, 'express').zones.desk.debts).toEqual([
    { id: 'd1', value: 2, trait: 'urgent' },
    { id: 'd2', value: 2, trait: 'urgent' },
    { id: 'd3', value: 2, trait: 'urgent' },
  ])
})

test('scores the final update, then ends without dealing', () => {
  const game = createGame(oneTurnRuleset, seed, 'express')
  const commands = burnWholeDeal(game)
  const beforeEnd = play(game, oneTurnRuleset, commands.slice(0, -1))
  const result = applyGameCommand(beforeEnd, oneTurnRuleset, [cmd.endTurn])

  if (!result.accepted) throw new Error('Expected the last turn to end.')

  expect(result.game.status).toBe('finished')
  expect(result.game.endReason).toBe('turn-limit')
  expect(result.game.turn).toBe(1)
  expect(result.game.score).toBe(3)
  expect(result.game.zones.desk.debts).toEqual([])
  expect(result.events.map((event) => event.type)).toEqual([
    'fire-burn-progressed',
    'fire-burned',
    'score-increased',
    'game-ended',
  ])
  expect(result.events.at(-1)).toEqual({ type: 'game-ended', reason: 'turn-limit' })
})

test('ignores the express turn limit in a classic game', () => {
  const game = createGame(oneTurnRuleset, seed, 'classic')
  const after = play(game, oneTurnRuleset, burnWholeDeal(game))

  expect(after.status).toBe('active')
  expect(after.turn).toBe(2)
  expect(after.zones.desk.debts).toHaveLength(oneTurnRuleset.turn.debtsDealt)
})

test('replays an express game to the same finished state', () => {
  const game = createGame(oneTurnRuleset, seed, 'express')
  const commands = burnWholeDeal(game)
  const replay = replayGame(oneTurnRuleset, seed, 'express', commands)

  expect(replay.accepted).toBe(true)
  expect(replay.game).toEqual(play(game, oneTurnRuleset, commands))
  expect(replay.game.status).toBe('finished')
})
