import type { Debt, ZoneId } from './engine'
import type { SlotReference } from './scene/slot-layout'

export type MovingDebtCardState =
  | {
      kind: 'picking'
      debtId: string
      source: SlotReference
    }
  | {
      kind: 'held'
      debtId: string
      source: SlotReference
    }
  | {
      /** A dealt card revealed at the focus position, then sent to its slot. */
      kind: 'dealing'
      debtId: string
      destination: SlotReference
    }
  | {
      kind: 'placing'
      debtId: string
      destination: SlotReference
    }

/** A debt that already left `Game`, still shown in its slot until its departure ends. */
export type GhostDebt = {
  debt: Debt
  zone: ZoneId
}

/**
 * Transient moving cards. A debt appears here while its committed card is
 * temporarily hidden in the rendered scene. This is the only record of each
 * card's phase; the director's private map holds DOM handles and motions.
 */
export const directorState = $state({
  movingDebtCards: [] as MovingDebtCardState[],
  fridgeDoorFrame: null as number | null,
  isFridgeDoorAnimating: false,
  /** Departing debts rebuilt from event data; never a copy of `Game`. */
  ghostDebts: [] as GhostDebt[],
  /** Dealt debts already in `Game`, hidden until their dealing effect lands. */
  pendingDebtIds: [] as string[],
  /** Fire debts whose burn gauge stays tucked behind the card until it slides out. */
  tuckedGaugeDebtIds: [] as string[],
  /**
   * Values shown until each slot's turn in a turn update, read once from the
   * game before the command: burn progress and cellar values by debt ID, and
   * the fridge's freezing progress.
   */
  shownBurnProgress: {} as Record<string, number>,
  shownDebtValues: {} as Record<string, number>,
  shownFreezeProgress: null as number | null,
  /** Zone resolving on its own (turn update, completed ceiling series), lit by the scene. */
  resolvingZone: null as ZoneId | null,
  /** Cross-fade duration between two zone lights, in ms. */
  zoneLightFade: 500,
  /** Score shown in the HUD while a presentation lags behind `Game`. */
  displayedScore: null as number | null,
  /** Presentations during which player input is blocked. */
  blockingPresentations: 0,
})
