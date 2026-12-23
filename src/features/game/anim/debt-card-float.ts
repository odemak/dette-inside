import type { MovingDebtCardView } from '../scene/moving-debt-card'
import { groupAnimations, type Motion } from './motion'

const floatTiming = { duration: 900, distance: 6 }

/** Gives a held debt a quiet loop until the player selects a destination. */
export function debtCardFloat(view: MovingDebtCardView): Motion {
  const float = view.card.animate(
    [{ transform: 'translateY(0)' }, { transform: `translateY(-${floatTiming.distance}px)` }],
    {
      duration: floatTiming.duration,
      direction: 'alternate',
      easing: 'ease-in-out',
      fill: 'both',
      iterations: Infinity,
    },
  )

  return groupAnimations([float], float)
}
