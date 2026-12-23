import { groupAnimations, type Motion } from './motion'

const goingTiming = { duration: 300, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' }

/** Generic departure of a debt card: it shrinks to its centre and fades out. */
export function debtGoing(card: HTMLElement): Motion {
  const animation = card.animate(
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(0)', opacity: 0 },
    ],
    { ...goingTiming, fill: 'forwards' },
  )

  return groupAnimations([animation], animation)
}
