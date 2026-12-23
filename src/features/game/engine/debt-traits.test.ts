import { expect, test } from 'vitest'
import { defaultRuleset } from '../../rulesets/rulesets'
import { cmd } from './commands'
import { applyGameCommand } from './apply-command'
import { createGame } from './create-game'
import { debtTraitForbiddenZone, debtTraits, type Debt, type DebtTrait, type Game } from './game'
import { hasAvailablePlayerAction } from './game-over'
import { legalMoveDestinations } from './moves'
import type { Ruleset } from './ruleset'

const seed = 420_042

function rulesetWithTraits(traits: Ruleset['debt']['traits']): Ruleset {
  return { ...defaultRuleset, debt: { ...defaultRuleset.debt, traits } }
}

/** A turn-one game whose desk holds exactly the given debts, fridge open. */
function gameWithDesk(debts: Debt[], zones: Partial<Game['zones']> = {}): Game {
  const game = createGame(defaultRuleset, seed, 'classic')

  return {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts },
      fridge: { ...game.zones.fridge, isOpen: true },
      ...zones,
    },
  }
}

test('deals the same debts, without traits, while the trait rate is zero', () => {
  const ruleset = rulesetWithTraits([{ fromTurn: 1, rate: 0, weights: { urgent: 1 } }])
  const game = createGame(ruleset, seed, 'classic')

  expect(game).toEqual(createGame(defaultRuleset, seed, 'classic'))
  expect(game.zones.desk.debts.every((debt) => debt.trait === undefined)).toBe(true)
})

test('draws traits deterministically from their weights', () => {
  const ruleset = rulesetWithTraits([{ fromTurn: 1, rate: 1, weights: { fragile: 1 } }])
  const game = createGame(ruleset, seed, 'classic')

  expect(game).toEqual(createGame(ruleset, seed, 'classic'))
  expect(game.zones.desk.debts.map((debt) => debt.trait)).toEqual(['fragile', 'fragile', 'fragile'])
  expect(game.zones.desk.debts[0].value).toBe(
    createGame(defaultRuleset, seed, 'classic').zones.desk.debts[0].value,
  )
})

test('follows the trait thresholds of a classic game', () => {
  const ruleset = rulesetWithTraits([
    { fromTurn: 1, rate: 0, weights: {} },
    { fromTurn: 2, rate: 1, weights: { urgent: 1 } },
  ])
  const game = createGame(ruleset, seed, 'classic')
  const result = applyGameCommand(
    { ...game, zones: { ...game.zones, desk: { debts: [] } } },
    ruleset,
    [cmd.endTurn],
  )

  if (!result.accepted) throw new Error('Expected the turn to end.')

  expect(game.zones.desk.debts.every((debt) => debt.trait === undefined)).toBe(true)
  expect(result.game.zones.desk.debts.map((debt) => debt.trait)).toEqual([
    'urgent',
    'urgent',
    'urgent',
  ])
})

test.each(debtTraits)('keeps a %s debt out of its forbidden zone', (trait: DebtTrait) => {
  const game = gameWithDesk([{ id: 't1', value: 3, trait }])
  const forbiddenZone = debtTraitForbiddenZone[trait]

  expect(legalMoveDestinations(game, defaultRuleset, 't1')).toEqual(
    defaultRuleset.moves.desk.filter((zone) => zone !== forbiddenZone),
  )

  const result = applyGameCommand(game, defaultRuleset, [cmd.moveDebt, 't1', forbiddenZone])

  expect(result.accepted).toBe(false)
  if (result.accepted) throw new Error('Expected the move to be rejected.')
  expect(result.error).toEqual({ code: 'debt-trait-forbids-destination' })
})

test('keeps the trait of a debt moved through the cellar', () => {
  const game = gameWithDesk([{ id: 't1', value: 3, trait: 'antifreeze' }])
  const result = applyGameCommand(game, defaultRuleset, [cmd.moveDebt, 't1', 'cellar'])

  if (!result.accepted) throw new Error('Expected the move to the cellar to be accepted.')

  expect(result.game.zones.cellar.debts).toEqual([{ id: 't1', value: 3, trait: 'antifreeze' }])
  expect(legalMoveDestinations(result.game, defaultRuleset, 't1')).toEqual(['fire', 'ceiling'])
})

test('ends the game when a trait forbids the only free zone', () => {
  const full = (prefix: string, length: number, trait?: DebtTrait) =>
    Array.from({ length }, (_, index) => ({ id: `${prefix}${index}`, value: 9, trait }))
  // Only the fire has room, and every cellar debt is fireproof too.
  const zones = {
    fridge: {
      debts: full('r', defaultRuleset.zones.fridge.capacity),
      isOpen: true,
      freezeProgress: 0,
    },
    ceiling: { debts: [{ id: 'h1', value: 2 }] },
    cellar: { debts: full('c', defaultRuleset.zones.cellar.capacity, 'fireproof') },
  }

  expect(
    hasAvailablePlayerAction(gameWithDesk([{ id: 't1', value: 3 }], zones), defaultRuleset),
  ).toBe(true)
  expect(
    hasAvailablePlayerAction(
      gameWithDesk([{ id: 't1', value: 3, trait: 'fireproof' }], zones),
      defaultRuleset,
    ),
  ).toBe(false)
})
