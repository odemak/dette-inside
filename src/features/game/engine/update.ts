import {
  debtTraits,
  type BurningDebt,
  type Debt,
  type DebtTrait,
  type Game,
  type GameMode,
} from './game'
import type { Ruleset } from './ruleset'
import type { GameEvent } from './events'
import { nextRandom } from './random'

export type DealResult = {
  debts: Debt[]
  randomState: number
  nextDebtId: number
}

export type TurnUpdateResult = {
  game: Game
  events: GameEvent[]
  /** The update closed the last turn of an express run: nothing was dealt. */
  isFinal: boolean
}

/**
 * Deals deterministic debts for the initial game state and each later turn.
 * Each debt draws its value, then, only while the trait rate is positive,
 * whether it has a trait, and only then which one.
 */
export function dealDebts(
  ruleset: Ruleset,
  mode: GameMode,
  turn: number,
  randomState: number,
  nextDebtId: number,
): DealResult {
  const valueEntry = distributionEntry(ruleset.debt.distribution, mode, turn)
  const traitEntry = distributionEntry(ruleset.debt.traits, mode, turn)
  const debts: Debt[] = []
  let state = randomState

  for (let index = 0; index < ruleset.turn.debtsDealt; index += 1) {
    const valueDraw = nextRandom(state)
    state = valueDraw.state
    const debt: Debt = {
      id: `d${nextDebtId + index}`,
      value: ruleset.debt.values[weightedIndex(valueEntry.weights, valueDraw.value)],
    }

    if (traitEntry.rate > 0) {
      const chanceDraw = nextRandom(state)
      state = chanceDraw.state

      if (chanceDraw.value < traitEntry.rate) {
        const traitDraw = nextRandom(state)
        state = traitDraw.state
        debt.trait = drawDebtTrait(traitEntry.weights, traitDraw.value)
      }
    }

    debts.push(debt)
  }

  return {
    debts,
    randomState: state,
    nextDebtId: nextDebtId + debts.length,
  }
}

/** Whether ending the current turn ends the run instead of starting a new turn. */
export function isFinalTurn(game: Game, ruleset: Ruleset): boolean {
  return game.mode === 'express' && game.turn >= ruleset.modes.express.turns
}

/**
 * Applies the ruleset-defined update phase before the next player phase
 * begins. After the last express turn the update still scores the fridge and
 * the fire, but the turn number stays and nothing is dealt.
 */
export function updateTurn(game: Game, ruleset: Ruleset): TurnUpdateResult {
  const isFinal = isFinalTurn(game, ruleset)
  let nextGame: Game = isFinal ? game : { ...game, turn: game.turn + 1 }
  const events: GameEvent[] = []

  for (const step of ruleset.turn.updateOrder) {
    switch (step) {
      case 'fridge':
        nextGame = updateFridge(nextGame, ruleset, events)
        break
      case 'fire':
        nextGame = updateFire(nextGame, ruleset, events)
        break
      case 'cellar':
        nextGame = updateCellar(nextGame, ruleset, events)
        break
      case 'deal':
        if (!isFinal) nextGame = dealTurnDebts(nextGame, ruleset, events)
        break
    }
  }

  return { game: nextGame, events, isFinal }
}

function updateFridge(game: Game, ruleset: Ruleset, events: GameEvent[]): Game {
  const { fridge } = game.zones

  if (fridge.isOpen || fridge.debts.length === 0) {
    return fridge.freezeProgress === 0
      ? game
      : {
          ...game,
          zones: { ...game.zones, fridge: { ...fridge, freezeProgress: 0 } },
        }
  }

  const freezeProgress = fridge.freezeProgress + 1

  if (freezeProgress < ruleset.zones.fridge.freezeTurns) {
    events.push({ type: 'fridge-freeze-progressed', progress: freezeProgress })
    return {
      ...game,
      zones: { ...game.zones, fridge: { ...fridge, freezeProgress } },
    }
  }

  const score = sumDebtValues(fridge.debts)
  events.push(
    { type: 'fridge-frozen', debts: fridge.debts },
    { type: 'score-increased', amount: score },
  )

  return {
    ...game,
    score: game.score + score,
    zones: {
      ...game.zones,
      fridge: { ...fridge, debts: [], freezeProgress: 0 },
    },
  }
}

function updateFire(game: Game, ruleset: Ruleset, events: GameEvent[]): Game {
  const progressedDebts = game.zones.fire.debts.map((burningDebt) => ({
    ...burningDebt,
    burnProgress: burningDebt.burnProgress + 1,
  }))

  if (progressedDebts.length === 0) return game

  events.push({ type: 'fire-burn-progressed', debts: progressedDebts })

  const burnedDebts = progressedDebts
    .filter((burningDebt) => isBurned(burningDebt, ruleset))
    .map((burningDebt) => burningDebt.debt)
  const remainingDebts = progressedDebts.filter((burningDebt) => !isBurned(burningDebt, ruleset))

  if (burnedDebts.length === 0) {
    return {
      ...game,
      zones: { ...game.zones, fire: { debts: remainingDebts } },
    }
  }

  const score = sumDebtValues(burnedDebts)
  events.push(
    { type: 'fire-burned', debts: burnedDebts },
    { type: 'score-increased', amount: score },
  )

  return {
    ...game,
    score: game.score + score,
    zones: { ...game.zones, fire: { debts: remainingDebts } },
  }
}

function updateCellar(game: Game, ruleset: Ruleset, events: GameEvent[]): Game {
  const debts = game.zones.cellar.debts.map((debt) => ({
    ...debt,
    value: Math.min(
      debt.value + ruleset.zones.cellar.valueIncreasePerTurn,
      ruleset.zones.cellar.maximumValue,
    ),
  }))

  if (debts.every((debt, index) => debt.value === game.zones.cellar.debts[index].value)) {
    return game
  }

  events.push({ type: 'cellar-debts-increased', debts })
  return {
    ...game,
    zones: { ...game.zones, cellar: { debts } },
  }
}

function dealTurnDebts(game: Game, ruleset: Ruleset, events: GameEvent[]): Game {
  const deal = dealDebts(ruleset, game.mode, game.turn, game.randomState, game.nextDebtId)
  events.push({ type: 'debts-dealt', debts: deal.debts })

  return {
    ...game,
    randomState: deal.randomState,
    nextDebtId: deal.nextDebtId,
    zones: {
      ...game.zones,
      desk: { debts: [...game.zones.desk.debts, ...deal.debts] },
    },
  }
}

function isBurned(burningDebt: BurningDebt, ruleset: Ruleset): boolean {
  return burningDebt.burnProgress >= burningDebt.debt.value * ruleset.zones.fire.turnsPerValue
}

function sumDebtValues(debts: Debt[]): number {
  return debts.reduce((total, debt) => total + debt.value, 0)
}

/** Classic runs follow the turn thresholds; express runs use the last entry from turn one. */
function distributionEntry<Entry extends { fromTurn: number }>(
  entries: Entry[],
  mode: GameMode,
  turn: number,
): Entry {
  const entry = mode === 'express' ? entries.at(-1) : entries.findLast((e) => e.fromTurn <= turn)

  if (entry === undefined) {
    throw new Error(`No debt distribution is defined for turn ${turn}.`)
  }

  return entry
}

function drawDebtTrait(weights: Partial<Record<DebtTrait, number>>, random: number): DebtTrait {
  return debtTraits[
    weightedIndex(
      debtTraits.map((trait) => weights[trait] ?? 0),
      random,
    )
  ]
}

/** Picks an index with a probability proportional to its weight. */
function weightedIndex(weights: number[], random: number): number {
  const totalWeight = weights.reduce((total, weight) => total + weight, 0)
  let threshold = random * totalWeight

  for (let index = 0; index < weights.length; index += 1) {
    threshold -= weights[index]

    if (threshold < 0) return index
  }

  throw new Error('Distribution weights must contain a positive total.')
}
