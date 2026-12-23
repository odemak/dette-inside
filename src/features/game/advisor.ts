import { canEndTurn, zoneCapacity, zoneDebts, type Game, type Ruleset } from './engine'

export type AdvisorContext = {
  game: Game
  ruleset: Ruleset
  /** Seconds since the player's last action (command, click or key). */
  idleSeconds: number
  /** A card is being moved: no advice gets in the way. */
  isCardSelected: boolean
}

/**
 * One piece of advice, shown when its condition holds, after the player has
 * idled long enough. Ordered: the first match wins.
 */
type AdvisorRule = {
  message: string
  /** Idle seconds before it appears; once shown, it stays without them. */
  afterIdleSeconds?: number
  applies: (context: AdvisorContext) => boolean
}

/**
 * A few nudges for moments where players tend to get stuck, not a step-by-step
 * guide. Pure, so each rule is testable with a crafted game.
 */
const advisorRules: AdvisorRule[] = [
  {
    message: 'Votre frigo est vide et fermé : ouvrez-le pour y ranger des dettes.',
    applies: ({ game, ruleset }) => {
      const { fridge } = game.zones
      const crowdedZones = (['fire', 'cellar'] as const).filter(
        (zone) => zoneDebts(game, zone).length >= zoneCapacity(ruleset, zone) - 1,
      )
      return (
        !fridge.isOpen &&
        fridge.debts.length === 0 &&
        game.zones.desk.debts.length > 0 &&
        crowdedZones.length > 0
      )
    },
  },
  {
    message: 'Bureau vide : vous pouvez terminer le tour.',
    afterIdleSeconds: 8,
    applies: ({ game, ruleset }) => game.zones.desk.debts.length === 0 && canEndTurn(game, ruleset),
  },
  {
    message: 'Sélectionnez une dette du bureau, puis la zone où la placer.',
    afterIdleSeconds: 20,
    applies: ({ game }) => game.zones.desk.debts.length > 0,
  },
]

/**
 * The advice to show now, if any. The `shown` one stays while its condition
 * holds, however active the player is, so an idle player has time to read it:
 * it goes once acted on (the fridge opened, the turn ended, a card selected).
 */
export function advice(context: AdvisorContext, shown: string | null = null): string | null {
  if (context.game.status !== 'active' || context.isCardSelected) return null
  const kept = advisorRules.find((rule) => rule.message === shown && rule.applies(context))
  if (kept) return kept.message
  const appearing = advisorRules.find(
    (rule) => context.idleSeconds >= (rule.afterIdleSeconds ?? 0) && rule.applies(context),
  )
  return appearing?.message ?? null
}
