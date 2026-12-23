import { groupAnimations, type Motion } from './motion'

/** A double pulse, e.g. a cellar card gaining value or the score rising. */
export function heartbeat(element: HTMLElement, duration = 420): Motion {
  // A newer beat on the same element simply takes over (later animations win);
  // the earlier one still completes, so sequences are never interrupted.
  const animation = element.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.2)', offset: 0.25 },
      { transform: 'scale(0.96)', offset: 0.5 },
      { transform: 'scale(1.08)', offset: 0.75 },
      { transform: 'scale(1)' },
    ],
    { duration, easing: 'ease-out' },
  )
  return groupAnimations([animation], animation)
}
