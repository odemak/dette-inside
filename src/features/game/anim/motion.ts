/** How a recipe ended; cancellation is an expected outcome, never an error. */
export type MotionOutcome = 'completed' | 'cancelled'

/** Handle returned by every anim/ recipe. `finished` never rejects. */
export type Motion = {
  finished: Promise<MotionOutcome>
  cancel: () => void
}

/** Groups Web Animations into one Motion; `completion` decides when it is finished. */
export function groupAnimations(animations: Animation[], completion: Animation): Motion {
  return {
    cancel: () => animations.forEach((animation) => animation.cancel()),
    finished: completion.finished.then(
      () => 'completed' as const,
      () => 'cancelled' as const,
    ),
  }
}

/**
 * Adapts an anime.js animation or timeline to Motion. anime.js resolves
 * `then()` only on completion, so cancellation settles `finished` here.
 */
export function animeMotion(animation: {
  then: (callback: () => void) => unknown
  cancel: () => unknown
}): Motion {
  const motion = deferred(() => animation.cancel())
  void animation.then(() => motion.settle('completed'))
  return motion
}

/**
 * A Motion settled from outside: by `settle`, or `'cancelled'` on cancel.
 * Settling twice keeps the first outcome.
 */
export function deferred(
  onCancel: () => void = () => undefined,
): Motion & { settle: (outcome: MotionOutcome) => void } {
  let settle: (outcome: MotionOutcome) => void = () => undefined
  const finished = new Promise<MotionOutcome>((resolve) => {
    settle = resolve
  })
  return {
    finished,
    settle,
    cancel: () => {
      onCancel()
      settle('cancelled')
    },
  }
}
