import { plural } from '../../platform/i18n/i18n'
import { debtTraitForbiddenZone, type DebtTrait, type Ruleset, type ZoneId } from './engine'

/** "1 milliard", "3 milliards": a debt amount in a sentence, never split over two lines. */
export function billions(count: number): string {
  return `${count}\u00a0${plural(count, 'milliard', 'milliards')}`
}

/** Player-facing zone names, in the French of the interface. */
export const zoneNames: Readonly<Record<ZoneId, string>> = {
  ceiling: 'Plafond',
  fridge: 'Frigo',
  fire: 'Feu',
  cellar: 'Cave',
  desk: 'Bureau',
}

/** How each zone works, as short paragraphs. Numbers come from the ruleset. */
export function zoneHelp(zone: ZoneId, ruleset: Ruleset): string[] {
  const { fire, fridge, ceiling, cellar } = ruleset.zones

  switch (zone) {
    case 'desk':
      return [
        `Vous recevrez ici ${ruleset.turn.debtsDealt} titres de dette à chaque tour.`,
        'Mettez-les au feu, au frigo, à la cave ou au plafond, puis terminez le tour.',
      ]
    case 'fire':
      return [
        `Le feu permet de brûler jusqu’à ${fire.capacity} dettes en même temps.`,
        `La combustion prend ${fire.turnsPerValue} ${plural(fire.turnsPerValue, 'tour', 'tours')} par milliard : une dette de 3 milliards brûle pendant ${3 * fire.turnsPerValue} tours avant de disparaître.`,
        'Une dette placée au feu ne peut plus être récupérée.',
      ]
    case 'fridge':
      return [
        'Le frigo doit être ouvert pour y placer une dette.',
        `Lorsqu’il est fermé, son contenu gèle et disparaît au bout de ${fridge.freezeTurns} tours.`,
        'Vous pouvez l’ouvrir et le fermer à tout moment, mais l’ouvrir remet la congélation à zéro.',
        'Une dette placée au frigo ne peut plus être récupérée.',
      ]
    case 'ceiling':
      return [
        'Le plafond ne peut accueillir que des dettes aux montants identiques.',
        `Dès que la série est complète, les ${ceiling.capacity} dettes disparaissent instantanément.`,
        'Une dette placée au plafond ne peut plus être récupérée.',
      ]
    case 'cellar':
      return [
        'La cave permet de stocker des dettes temporairement.',
        'Vous pourrez les récupérer à tout moment pour les placer ailleurs.',
        `Attention aux intérêts : les dettes placées à la cave augmenteront de ${billions(cellar.valueIncreasePerTurn)} par tour !`,
      ]
  }
}

/** Trait names, as adjectives of « dette ». */
export const debtTraitNames: Readonly<Record<DebtTrait, string>> = {
  antifreeze: 'Antigel',
  fireproof: 'Ignifugée',
  fragile: 'Charge lourde',
  urgent: 'Urgente',
}

/** "au frigo", "à la cave"…: where a debt goes, for a sentence. */
const zoneDestinations: Readonly<Record<ZoneId, string>> = {
  ceiling: 'au plafond',
  fridge: 'au frigo',
  fire: 'au feu',
  cellar: 'à la cave',
  desk: 'sur le bureau',
}

/** The rule a trait adds, e.g. "Cette dette ne peut pas aller au feu". */
export function debtTraitRule(trait: DebtTrait): string {
  return `Cette dette ne peut pas aller ${zoneDestinations[debtTraitForbiddenZone[trait]]}`
}
