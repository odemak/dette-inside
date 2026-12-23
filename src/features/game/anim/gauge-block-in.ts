import { groupAnimations, type Motion } from './motion'

/** A gauge's newly filled block lands in place: from five times its size, fading in. */
export function gaugeBlockIn(block: HTMLElement): Motion {
  const animation = block.animate(
    [
      { transform: 'scale(5)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 320, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
  )
  return groupAnimations([animation], animation)
}
