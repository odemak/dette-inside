import { expect, test } from 'vitest'
import { defaultRuleset } from '../../rulesets/rulesets'
import { cmd } from './commands'
import { applyGameCommand, canEndTurn } from './apply-command'
import { createGame } from './create-game'
import { zoneDebts, zoneIds } from './game'
import { ceilingRequiredValue, legalMoveDestinations } from './moves'
import { hasAvailablePlayerAction } from './game-over'
import { zoneCapacity } from './ruleset'

test('runs engine tests without browser globals', () => {
  expect(typeof window).toBe('undefined')
})

test('creates a repeatable first player phase from a seed', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')

  expect(game).toEqual(createGame(defaultRuleset, 420_042, 'classic'))
  expect(game.turn).toBe(1)
  expect(game.zones.desk.debts).toHaveLength(defaultRuleset.turn.debtsDealt)
  expect(game.zones.desk.debts.map((debt) => debt.id)).toEqual(['d1', 'd2', 'd3'])
  expect(game.endReason).toBeNull()
  expect(
    game.zones.desk.debts.every((debt) => defaultRuleset.debt.values.includes(debt.value)),
  ).toBe(true)
  expect(game.zones.fridge).toEqual({ debts: [], isOpen: false, freezeProgress: 0 })
  expect(game.zones.ceiling).toEqual({ debts: [] })
  expect(game.zones.fire).toEqual({ debts: [] })
  expect(game.zones.cellar).toEqual({ debts: [] })
})

test('sets the fridge door without mutating the previous game', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const result = applyGameCommand(game, defaultRuleset, [cmd.setFridgeDoor, true])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the fridge command to be accepted.')

  expect(result.game.zones.fridge.isOpen).toBe(true)
  expect(result.events).toEqual([{ type: 'fridge-door-set', isOpen: true }])
  expect(game.zones.fridge.isOpen).toBe(false)
})

test('resets fridge freezing progress when opening the door', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const gameWithFreezingFridge = {
    ...game,
    zones: {
      ...game.zones,
      fridge: {
        debts: [{ id: 'f1', value: 2 }],
        isOpen: false,
        freezeProgress: 3,
      },
    },
  }
  const result = applyGameCommand(gameWithFreezingFridge, defaultRuleset, [cmd.setFridgeDoor, true])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the fridge command to be accepted.')

  expect(result.game.zones.fridge.freezeProgress).toBe(0)
})

test('rejects a command with an explicit error code', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const result = applyGameCommand({ ...game, status: 'finished' }, defaultRuleset, [
    cmd.setFridgeDoor,
    true,
  ])

  expect(result).toEqual({
    accepted: false,
    game: { ...game, status: 'finished' },
    error: { code: 'game-finished' },
  })
})

test('moves a debt to the fire with its combustion progress initialized', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = game.zones.desk.debts[0]
  const result = applyGameCommand(game, defaultRuleset, [cmd.moveDebt, debt.id, 'fire'])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the move to be accepted.')

  expect(result.game.zones.desk.debts).not.toContainEqual(debt)
  expect(result.game.zones.fire.debts).toEqual([{ debt, burnProgress: 0 }])
  expect(result.events).toEqual([
    {
      type: 'debt-moved',
      debtId: debt.id,
      source: 'desk',
      destination: 'fire',
      destinationIndex: 0,
    },
  ])
  expect(game.zones.desk.debts).toContainEqual(debt)
})

test('rejects a move to a closed fridge', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = game.zones.desk.debts[0]
  const result = applyGameCommand(game, defaultRuleset, [cmd.moveDebt, debt.id, 'fridge'])

  expect(result).toEqual({
    accepted: false,
    game,
    error: { code: 'fridge-closed' },
  })
})

test('lists only the destinations currently accepted for a debt', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = game.zones.desk.debts[0]

  expect(legalMoveDestinations(game, defaultRuleset, debt.id)).toEqual([
    'fire',
    'ceiling',
    'cellar',
  ])

  const gameWithOpenFridge = {
    ...game,
    zones: {
      ...game.zones,
      fridge: { ...game.zones.fridge, isOpen: true },
    },
  }

  expect(legalMoveDestinations(gameWithOpenFridge, defaultRuleset, debt.id)).toEqual([
    'fire',
    'fridge',
    'ceiling',
    'cellar',
  ])
})

test('moves a cellar debt to an open fridge', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = { id: 'c1', value: 3 }
  const gameWithOpenFridge = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [] },
      fridge: { ...game.zones.fridge, isOpen: true },
      cellar: { debts: [debt] },
    },
  }
  const result = applyGameCommand(gameWithOpenFridge, defaultRuleset, [
    cmd.moveDebt,
    debt.id,
    'fridge',
  ])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the move to be accepted.')

  expect(result.game.zones.cellar.debts).toEqual([])
  expect(result.game.zones.fridge.debts).toEqual([debt])
  expect(result.events).toEqual([
    {
      type: 'debt-moved',
      debtId: debt.id,
      source: 'cellar',
      destination: 'fridge',
      destinationIndex: 0,
    },
  ])
})

test('rejects a ceiling debt with a different value from its series', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = { id: 'd4', value: 3 }
  const gameWithCeilingSeries = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [debt] },
      ceiling: { debts: [{ id: 'd1', value: 2 }] },
    },
  }
  const result = applyGameCommand(gameWithCeilingSeries, defaultRuleset, [
    cmd.moveDebt,
    debt.id,
    'ceiling',
  ])

  expect(result).toEqual({
    accepted: false,
    game: gameWithCeilingSeries,
    error: { code: 'ceiling-value-mismatch' },
  })
})

test('requires the value of a started ceiling series', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  expect(ceilingRequiredValue(game)).toBeNull()
  const started = {
    ...game,
    zones: { ...game.zones, ceiling: { debts: [{ id: 'd1', value: 2 }] } },
  }
  expect(ceilingRequiredValue(started)).toBe(2)
})

test('clears a complete ceiling series and adds its value to the score', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = { id: 'd4', value: 3 }
  const ceilingDebts = [
    { id: 'd1', value: 3 },
    { id: 'd2', value: 3 },
    { id: 'd3', value: 3 },
  ]
  const gameWithCeilingSeries = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [debt] },
      ceiling: { debts: ceilingDebts },
    },
  }
  const result = applyGameCommand(gameWithCeilingSeries, defaultRuleset, [
    cmd.moveDebt,
    debt.id,
    'ceiling',
  ])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the ceiling move to be accepted.')

  expect(result.game.zones.ceiling.debts).toEqual([])
  expect(result.game.score).toBe(12)
  expect(result.events).toEqual([
    {
      type: 'debt-moved',
      debtId: debt.id,
      source: 'desk',
      destination: 'ceiling',
      destinationIndex: 3,
    },
    { type: 'ceiling-series-cleared', debts: [...ceilingDebts, debt] },
    { type: 'score-increased', amount: 12 },
  ])
})

test('rejects ending a turn with debts still on the desk', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const result = applyGameCommand(game, defaultRuleset, [cmd.endTurn])

  expect(result).toEqual({
    accepted: false,
    game,
    error: { code: 'desk-not-empty' },
  })
})

test('finds a fridge move available after virtually opening its door', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const gameWithOnlyClosedFridgeSpace = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [{ id: 'd1', value: 1 }] },
      fire: {
        debts: Array.from({ length: defaultRuleset.zones.fire.capacity }, (_, index) => ({
          debt: { id: `f${index}`, value: 9 },
          burnProgress: 0,
        })),
      },
      fridge: { debts: [], isOpen: false, freezeProgress: 0 },
      ceiling: { debts: [{ id: 'h1', value: 2 }] },
      cellar: {
        debts: Array.from({ length: defaultRuleset.zones.cellar.capacity }, (_, index) => ({
          id: `c${index}`,
          value: 3,
        })),
      },
    },
  }

  expect(hasAvailablePlayerAction(gameWithOnlyClosedFridgeSpace, defaultRuleset)).toBe(true)
})

test('ends the game after a move leaves no productive action', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const gameWithOneLastMove = {
    ...game,
    zones: {
      ...game.zones,
      desk: {
        debts: [
          { id: 'd1', value: 1 },
          { id: 'd2', value: 3 },
        ],
      },
      fire: {
        debts: Array.from({ length: defaultRuleset.zones.fire.capacity - 1 }, (_, index) => ({
          debt: { id: `f${index}`, value: 9 },
          burnProgress: 0,
        })),
      },
      fridge: {
        debts: Array.from({ length: defaultRuleset.zones.fridge.capacity }, (_, index) => ({
          id: `r${index}`,
          value: 9,
        })),
        isOpen: false,
        freezeProgress: 0,
      },
      ceiling: { debts: [{ id: 'h1', value: 2 }] },
      cellar: {
        debts: Array.from({ length: defaultRuleset.zones.cellar.capacity }, (_, index) => ({
          id: `c${index}`,
          value: 3,
        })),
      },
    },
  }
  const result = applyGameCommand(gameWithOneLastMove, defaultRuleset, [cmd.moveDebt, 'd1', 'fire'])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the last move to be accepted.')

  expect(result.game.status).toBe('finished')
  expect(result.events).toEqual([
    { type: 'debt-moved', debtId: 'd1', source: 'desk', destination: 'fire', destinationIndex: 3 },
    { type: 'game-ended', reason: 'blocked' },
  ])
})

test('ends the game when a newly dealt debt has no productive action', () => {
  const ruleset = {
    ...defaultRuleset,
    debt: {
      ...defaultRuleset.debt,
      values: [1, 2],
      distribution: [{ fromTurn: 1, weights: [1, 0] }],
    },
    turn: { ...defaultRuleset.turn, debtsDealt: 1 },
  }
  const game = createGame(ruleset, 420_042, 'classic')
  const gameReadyToEndTurn = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [] },
      fire: {
        debts: Array.from({ length: ruleset.zones.fire.capacity }, (_, index) => ({
          debt: { id: `f${index}`, value: 9 },
          burnProgress: 0,
        })),
      },
      fridge: {
        debts: Array.from({ length: ruleset.zones.fridge.capacity }, (_, index) => ({
          id: `r${index}`,
          value: 9,
        })),
        isOpen: false,
        freezeProgress: 0,
      },
      ceiling: { debts: [{ id: 'h1', value: 2 }] },
      cellar: {
        debts: Array.from({ length: ruleset.zones.cellar.capacity }, (_, index) => ({
          id: `c${index}`,
          value: 9,
        })),
      },
    },
  }
  const result = applyGameCommand(gameReadyToEndTurn, ruleset, [cmd.endTurn])

  expect(result.accepted).toBe(true)

  if (!result.accepted) throw new Error('Expected the turn to end.')

  expect(result.game.status).toBe('finished')
  expect(result.game.zones.desk.debts).toEqual([{ id: 'd2', value: 1 }])
  expect(result.game.endReason).toBe('blocked')
  expect(result.events.at(-1)).toEqual({ type: 'game-ended', reason: 'blocked' })
})

test('updates zones and deals the next turn in ruleset order', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const gameReadyToEndTurn = {
    ...game,
    zones: {
      ...game.zones,
      desk: { debts: [] },
      fridge: {
        debts: [{ id: 'f1', value: 2 }],
        isOpen: false,
        freezeProgress: defaultRuleset.zones.fridge.freezeTurns - 1,
      },
      fire: {
        debts: [{ debt: { id: 'b1', value: 1 }, burnProgress: 0 }],
      },
      cellar: { debts: [{ id: 'c1', value: 8 }] },
    },
  }
  const result = applyGameCommand(gameReadyToEndTurn, defaultRuleset, [cmd.endTurn])

  expect(result.accepted).toBe(true)
  expect(result).toEqual(applyGameCommand(gameReadyToEndTurn, defaultRuleset, [cmd.endTurn]))

  if (!result.accepted) throw new Error('Expected the turn to end.')

  expect(result.game.turn).toBe(2)
  expect(result.game.score).toBe(3)
  expect(result.game.zones.fridge).toEqual({ debts: [], isOpen: false, freezeProgress: 0 })
  expect(result.game.zones.fire.debts).toEqual([])
  expect(result.game.zones.cellar.debts).toEqual([{ id: 'c1', value: 9 }])
  expect(result.game.zones.desk.debts.map((debt) => debt.id)).toEqual(['d4', 'd5', 'd6'])
  expect(result.events).toMatchObject([
    { type: 'fridge-frozen', debts: [{ id: 'f1', value: 2 }] },
    { type: 'score-increased', amount: 2 },
    { type: 'fire-burn-progressed' },
    { type: 'fire-burned', debts: [{ id: 'b1', value: 1 }] },
    { type: 'score-increased', amount: 1 },
    { type: 'cellar-debts-increased', debts: [{ id: 'c1', value: 9 }] },
    { type: 'debts-dealt' },
  ])
})

test('reads the debts of any zone, unwrapping burning debts', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const debt = game.zones.desk.debts[0]
  const result = applyGameCommand(game, defaultRuleset, [cmd.moveDebt, debt.id, 'fire'])

  if (!result.accepted) throw new Error('Expected the move to be accepted.')

  expect(zoneDebts(result.game, 'fire')).toEqual([debt])
  expect(zoneDebts(result.game, 'desk')).toEqual(result.game.zones.desk.debts)
  expect(zoneIds.flatMap((zone) => zoneDebts(result.game, zone))).toHaveLength(3)
})

test('uses one deal as the desk capacity and the ruleset for other zones', () => {
  expect(zoneCapacity(defaultRuleset, 'desk')).toBe(defaultRuleset.turn.debtsDealt)
  expect(zoneCapacity(defaultRuleset, 'fridge')).toBe(defaultRuleset.zones.fridge.capacity)
})

test('allows ending the turn only once the desk is empty and the game active', () => {
  const game = createGame(defaultRuleset, 420_042, 'classic')
  const emptyDesk = { ...game, zones: { ...game.zones, desk: { debts: [] } } }

  expect(canEndTurn(game, defaultRuleset)).toBe(false)
  expect(canEndTurn(emptyDesk, defaultRuleset)).toBe(true)
  expect(canEndTurn({ ...emptyDesk, status: 'finished' }, defaultRuleset)).toBe(false)
})
