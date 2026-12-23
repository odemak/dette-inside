import fireproofShield from '../../../assets/icons/fire-shield.svg'
import antifreezeShield from '../../../assets/icons/freeze-shield.svg'
import urgentShield from '../../../assets/icons/clock-shield.svg'
import heavyShield from '../../../assets/icons/heavy-shield.svg'
import fireproofSymbol from '../../../assets/icons/fire.svg'
import antifreezeSymbol from '../../../assets/icons/freeze.svg'
import urgentSymbol from '../../../assets/icons/clock.svg'
import heavySymbol from '../../../assets/icons/heavy.svg'
import fireproofCrossed from '../../../assets/icons/fire-crossed.svg'
import antifreezeCrossed from '../../../assets/icons/freeze-crossed.svg'
import urgentCrossed from '../../../assets/icons/clock-crossed.svg'
import heavyCrossed from '../../../assets/icons/heavy-crossed.svg'
import type { DebtTrait } from '../engine'

/** Each trait's pictogram in its three versions. */
type TraitIcons = Readonly<Record<DebtTrait, string>>

/** The shield, an ornament worn by the trait's cards. */
export const debtTraitShields: TraitIcons = {
  antifreeze: antifreezeShield,
  fireproof: fireproofShield,
  fragile: heavyShield,
  urgent: urgentShield,
}

/** The plain symbol, beside the trait's name in its description. */
export const debtTraitSymbols: TraitIcons = {
  antifreeze: antifreezeSymbol,
  fireproof: fireproofSymbol,
  fragile: heavySymbol,
  urgent: urgentSymbol,
}

/** The crossed-out symbol, in the free slots the trait forbids. */
export const debtTraitCrossedIcons: TraitIcons = {
  antifreeze: antifreezeCrossed,
  fireproof: fireproofCrossed,
  fragile: heavyCrossed,
  urgent: urgentCrossed,
}
