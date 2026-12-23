import {
  debtTraitForbiddenZone,
  zoneDebts,
  zoneIds,
  type Debt,
  type Game,
  type GameZones,
  type ZoneId,
} from './game'
import { zoneCapacity, type Ruleset } from './ruleset'
import type { GameEvent } from './events'

type MovableZoneId = 'desk' | 'cellar'

export type MoveDebtErrorCode =
  | 'debt-not-found'
  | 'debt-not-movable'
  | 'destination-not-allowed'
  | 'debt-trait-forbids-destination'
  | 'destination-full'
  | 'fridge-closed'
  | 'ceiling-value-mismatch'

export type MoveDebtResult =
  | {
      accepted: true
      game: Game
      events: GameEvent[]
    }
  | {
      accepted: false
      code: MoveDebtErrorCode
    }

/** Returns destinations currently accepted for one movable debt without changing Game. */
export function legalMoveDestinations(game: Game, ruleset: Ruleset, debtId: string): ZoneId[] {
  const source = findMovableDebt(game, debtId)
  if (source === null) return []

  return ruleset.moves[source.zone].filter(
    (destination) => moveDestinationErrorCode(game, ruleset, source, destination) === null,
  )
}

/** Moves a debt from one of the player's two movable zones into a legal destination. */
export function moveDebt(
  game: Game,
  ruleset: Ruleset,
  debtId: string,
  destination: ZoneId,
): MoveDebtResult {
  const source = findMovableDebt(game, debtId)

  if (source === null) {
    return {
      accepted: false,
      code: debtExists(game, debtId) ? 'debt-not-movable' : 'debt-not-found',
    }
  }

  const errorCode = moveDestinationErrorCode(game, ruleset, source, destination)
  if (errorCode !== null) return { accepted: false, code: errorCode }

  const destinationIndex = zoneDebts(game, destination).length
  const zones = addDebtToZone(
    removeDebtFromSource(game, source.zone, source.debt.id),
    destination,
    source.debt,
  )
  const events: GameEvent[] = [
    {
      type: 'debt-moved',
      debtId: source.debt.id,
      source: source.zone,
      destination,
      destinationIndex,
    },
  ]

  const ceilingDebts = zones.ceiling.debts
  const completesCeilingSeries =
    destination === 'ceiling' && ceilingDebts.length >= ruleset.zones.ceiling.capacity

  if (!completesCeilingSeries) {
    return { accepted: true, game: { ...game, zones }, events }
  }

  const score = ceilingDebts.reduce((total, debt) => total + debt.value, 0)

  return {
    accepted: true,
    game: {
      ...game,
      score: game.score + score,
      zones: { ...zones, ceiling: { debts: [] } },
    },
    events: [
      ...events,
      { type: 'ceiling-series-cleared', debts: ceilingDebts },
      { type: 'score-increased', amount: score },
    ],
  }
}

function findMovableDebt(game: Game, debtId: string): { zone: MovableZoneId; debt: Debt } | null {
  const deskDebt = game.zones.desk.debts.find((debt) => debt.id === debtId)

  if (deskDebt !== undefined) return { zone: 'desk', debt: deskDebt }

  const cellarDebt = game.zones.cellar.debts.find((debt) => debt.id === debtId)

  return cellarDebt === undefined ? null : { zone: 'cellar', debt: cellarDebt }
}

/** The value every debt of the ceiling series must share, once it has started. */
export function ceilingRequiredValue(game: Game): number | null {
  return game.zones.ceiling.debts[0]?.value ?? null
}

/** Shares move validation between the engine command and its read-only query. */
function moveDestinationErrorCode(
  game: Game,
  ruleset: Ruleset,
  source: { zone: MovableZoneId; debt: Debt },
  destination: ZoneId,
): MoveDebtErrorCode | null {
  if (destination === 'desk' || !ruleset.moves[source.zone].includes(destination)) {
    return 'destination-not-allowed'
  }

  if (
    source.debt.trait !== undefined &&
    debtTraitForbiddenZone[source.debt.trait] === destination
  ) {
    return 'debt-trait-forbids-destination'
  }

  if (destination === 'fridge' && !game.zones.fridge.isOpen) {
    return 'fridge-closed'
  }

  if (zoneDebts(game, destination).length >= zoneCapacity(ruleset, destination)) {
    return 'destination-full'
  }

  const requiredValue = ceilingRequiredValue(game)
  if (destination === 'ceiling' && requiredValue !== null && requiredValue !== source.debt.value) {
    return 'ceiling-value-mismatch'
  }

  return null
}

function debtExists(game: Game, debtId: string): boolean {
  return zoneIds.some((zone) => zoneDebts(game, zone).some((debt) => debt.id === debtId))
}

function removeDebtFromSource(game: Game, source: MovableZoneId, debtId: string): GameZones {
  if (source === 'desk') {
    return {
      ...game.zones,
      desk: { debts: game.zones.desk.debts.filter((debt) => debt.id !== debtId) },
    }
  }

  return {
    ...game.zones,
    cellar: { debts: game.zones.cellar.debts.filter((debt) => debt.id !== debtId) },
  }
}

/** Appends a debt to a zone; a debt entering the fire starts its combustion. */
function addDebtToZone(zones: GameZones, zone: ZoneId, debt: Debt): GameZones {
  switch (zone) {
    case 'desk':
      return { ...zones, desk: { debts: [...zones.desk.debts, debt] } }
    case 'fire':
      return { ...zones, fire: { debts: [...zones.fire.debts, { debt, burnProgress: 0 }] } }
    case 'fridge':
      return { ...zones, fridge: { ...zones.fridge, debts: [...zones.fridge.debts, debt] } }
    case 'ceiling':
      return { ...zones, ceiling: { debts: [...zones.ceiling.debts, debt] } }
    case 'cellar':
      return { ...zones, cellar: { debts: [...zones.cellar.debts, debt] } }
  }
}
