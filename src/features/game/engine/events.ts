import type { BurningDebt, Debt, GameEndReason, ZoneId } from './game'

/** Describes an observable engine transition without becoming persisted replay data. */
export type GameEvent =
  | {
      type: 'fridge-door-set'
      isOpen: boolean
    }
  | {
      type: 'debt-moved'
      debtId: string
      source: 'desk' | 'cellar'
      destination: ZoneId
      /** Position occupied before a follow-up game event can alter the zone. */
      destinationIndex: number
    }
  | {
      type: 'ceiling-series-cleared'
      debts: Debt[]
    }
  | {
      type: 'score-increased'
      amount: number
    }
  | {
      type: 'fridge-freeze-progressed'
      progress: number
    }
  | {
      type: 'fridge-frozen'
      debts: Debt[]
    }
  | {
      type: 'fire-burn-progressed'
      debts: BurningDebt[]
    }
  | {
      type: 'fire-burned'
      debts: Debt[]
    }
  | {
      type: 'cellar-debts-increased'
      debts: Debt[]
    }
  | {
      type: 'debts-dealt'
      debts: Debt[]
    }
  | {
      type: 'game-ended'
      reason: GameEndReason
    }
