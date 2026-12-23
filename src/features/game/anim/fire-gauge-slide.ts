import { groupAnimations, type Motion } from './motion'
import { stagger } from './sequence'

const slideTiming = { duration: 220, gap: 80 }
const tucked = 'translateX(18px)'
const shown = 'translateX(0)'

/** The burn gauge slides out from behind its card: bar first, then label. */
export function fireGaugeIn(parts: HTMLElement[]): Motion {
  return stagger(parts, slideTiming.gap, (part) =>
    slide(part, [tucked, shown], 'cubic-bezier(0.22, 0.61, 0.36, 1)'),
  )
}

/**
 * The burn gauge shrinks into the centre of its card, which is about to depart.
 * Slightly shorter than the card's departure so it vanishes behind the card.
 */
export function fireGaugeOut(gauge: HTMLElement): Motion {
  const animation = gauge.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], {
    duration: 240,
    easing: 'cubic-bezier(0.55, 0, 1, 0.45)',
    fill: 'forwards',
  })
  return groupAnimations([animation], animation)
}

function slide(part: HTMLElement, [from, to]: string[], easing: string): Motion {
  const animation = part.animate([{ transform: from }, { transform: to }], {
    duration: slideTiming.duration,
    easing,
    fill: 'both',
  })
  return groupAnimations([animation], animation)
}
