/**
 * The guided start: two dialogs in a row once the opening hand is dealt (the
 * concepts, then where to find help), before the player's own first turn. It
 * constrains nothing: zones are learnt through their "?" help.
 */
import type { Ruleset } from '../engine'

export type TutorialStep = 'welcome' | 'help'

export type TutorialDialogContent = {
  title: string
  paragraphs: string[]
  action: string
}

/** The texts of each step; numbers come from the ruleset. */
export function tutorialDialog(step: TutorialStep, ruleset: Ruleset): TutorialDialogContent {
  if (step === 'welcome')
    return {
      title: 'Bienvenue à l’Élysée !',
      paragraphs: [
        'Vous avez la lourde responsabilité de résorber la dette colossale de notre pays.',
        `Chaque tour, vous recevrez ${ruleset.turn.debtsDealt} nouveaux titres de dette.`,
        'Vous devrez vous en débarrasser en les répartissant entre les 4 zones disponibles : au frigo, au feu, à la cave, ou pendus au plafond.',
      ],
      action: 'Suivant',
    }
  return {
    title: 'Besoin d’aide ?',
    paragraphs: [
      'Chaque zone élimine la dette à sa manière : cliquez sur les boutons « ? » pour en découvrir le fonctionnement.',
      'Chaque milliard de dette résorbé s’ajoute à votre score, la partie s’arrête lorsque plus aucune dette ne peut être placée.',
      'Bonne chance !',
    ],
    action: 'C’est parti',
  }
}
