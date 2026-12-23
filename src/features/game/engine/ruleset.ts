import type { DebtTrait, ZoneId } from './game'

export type RulesetVersion = `${number}.${number}.${number}`

/** Immutable configuration accepted by the deterministic engine. */
export type Ruleset = {
  version: RulesetVersion
  turn: {
    debtsDealt: number
    /** Ordered turn sequence; changing it changes replay outcomes. */
    updateOrder: Array<'fridge' | 'fire' | 'cellar' | 'deal'>
    requiresEmptyDeskToEnd: boolean
  }
  debt: {
    values: number[]
    distribution: Array<{
      /** Inclusive turn threshold from which this distribution applies. */
      fromTurn: number
      weights: number[]
    }>
    /**
     * Inclusive turn thresholds, like `distribution`. Each dealt debt first
     * draws whether it has a trait (`rate`, in [0, 1]), then which one
     * (`weights`; a missing trait weighs 0).
     */
    traits: Array<{
      fromTurn: number
      rate: number
      weights: Partial<Record<DebtTrait, number>>
    }>
  }
  zones: {
    fire: { capacity: number; turnsPerValue: number }
    fridge: {
      capacity: number
      freezeTurns: number
    }
    ceiling: {
      capacity: number
    }
    cellar: {
      capacity: number
      valueIncreasePerTurn: number
      maximumValue: number
    }
  }
  moves: Record<'desk' | 'cellar', ZoneId[]>
  gameOver: {
    condition: 'no-available-destination'
  }
  modes: {
    /** Short runs dealt with the last distribution entries from turn one. */
    express: {
      /** The game ends after the update that follows this turn. */
      turns: number
    }
  }
}

/** Number of debts a zone can hold; the desk holds exactly one deal. */
export function zoneCapacity(ruleset: Ruleset, zone: ZoneId): number {
  return zone === 'desk' ? ruleset.turn.debtsDealt : ruleset.zones[zone].capacity
}
