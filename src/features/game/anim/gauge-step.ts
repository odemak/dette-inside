import { groupAnimations, type Motion } from './motion'

/** A gauge gains one step (burning or freezing +1): a short, single pulse. */
export function gaugeStep(gauge: HTMLElement): Motion {
  const animation = gauge.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.15)', offset: 0.4 },
      { transform: 'scale(1)' },
    ],
    { duration: 300, easing: 'ease-out' },
  )
  return groupAnimations([animation], animation)
}
