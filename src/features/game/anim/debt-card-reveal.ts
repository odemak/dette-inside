import type { MovingDebtCardView } from '../scene/moving-debt-card'
import { groupAnimations, type Motion } from './motion'

const revealTiming = { duration: 250, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }

/** A dealt card turns around its vertical axis from edge-on to face-on. */
export function debtCardReveal(view: MovingDebtCardView): Motion {
  const animation = view.card.animate(
    [{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(0deg)' }],
    { ...revealTiming, fill: 'both' },
  )

  return groupAnimations([animation], animation)
}
