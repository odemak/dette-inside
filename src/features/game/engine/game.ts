export type ZoneId = 'desk' | 'fire' | 'fridge' | 'ceiling' | 'cellar'

/** `blocked`: no productive action left; `turn-limit`: the express run is over. */
export type GameEndReason = 'blocked' | 'turn-limit'

/** Rules variant of a run; it selects how debts are dealt and when the game ends. */
export type GameMode = 'classic' | 'express'

/** A placement constraint some debts are dealt with; each forbids one zone. */
export type DebtTrait = 'antifreeze' | 'fireproof' | 'fragile' | 'urgent'

/** Every trait, in the stable order used to draw one; changing it changes replays. */
export const debtTraits: readonly DebtTrait[] = ['antifreeze', 'fireproof', 'fragile', 'urgent']

/** The zone each trait keeps its debt out of. */
export const debtTraitForbiddenZone: Readonly<Record<DebtTrait, ZoneId>> = {
  antifreeze: 'fridge',
  fireproof: 'fire',
  fragile: 'ceiling',
  urgent: 'cellar',
}

/** A debt keeps its identity, and its trait if any, while moving between game zones. */
export type Debt = {
  id: string
  value: number
  trait?: DebtTrait
}

/** Holds debts dealt to the player; its capacity is defined by the ruleset. */
export type Desk = {
  debts: Debt[]
}

/** Tracks the fridge door and uninterrupted progress towards freezing its contents. */
export type Fridge = {
  debts: Debt[]
  isOpen: boolean
  freezeProgress: number
}

/** Holds a series of debts that must share the first debt's value. */
export type Ceiling = {
  debts: Debt[]
}

/** A debt in the fire tracks the completed turns of its own combustion. */
export type BurningDebt = {
  debt: Debt
  burnProgress: number
}

export type Fire = {
  debts: BurningDebt[]
}

/** Stores debts that can later return to another playable zone. */
export type Cellar = {
  debts: Debt[]
}

export type GameZones = {
  desk: Desk
  fire: Fire
  fridge: Fridge
  ceiling: Ceiling
  cellar: Cellar
}

/** Complete deterministic state rebuilt from a ruleset, seed, and command log. */
export type Game = {
  status: 'active' | 'finished'
  /** Why a finished game ended (null while active); derived on replay, never saved. */
  endReason: GameEndReason | null
  mode: GameMode
  seed: number
  randomState: number
  turn: number
  score: number
  nextDebtId: number
  zones: GameZones
}

/** Every zone, in a stable iteration order. */
export const zoneIds: readonly ZoneId[] = ['desk', 'fire', 'fridge', 'ceiling', 'cellar']

/** Debts held by one zone; fire debts are returned without their burn progress. */
export function zoneDebts(game: Game, zone: ZoneId): Debt[] {
  return zone === 'fire' ? game.zones.fire.debts.map(({ debt }) => debt) : game.zones[zone].debts
}
