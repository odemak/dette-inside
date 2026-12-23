import { deferred, type Motion, type MotionOutcome } from './motion'

/** A pause inside a sequence, cancellable like any effect. */
export function wait(ms: number): Motion {
  const pause = deferred(() => clearTimeout(timer))
  const timer = setTimeout(() => pause.settle('completed'), ms)
  return pause
}

/** Starts one effect per item, `gap` ms apart; finishes when they all have. */
export function stagger<T>(
  items: readonly T[],
  gap: number,
  effect: (item: T, index: number) => Motion,
): Motion {
  const pauses = items.map((_, index) => wait(index * gap))
  const started: Motion[] = []

  const outcomes = pauses.map(async (pause, index): Promise<MotionOutcome> => {
    if ((await pause.finished) === 'cancelled') return 'cancelled'
    const motion = effect(items[index], index)
    started.push(motion)
    return motion.finished
  })

  return {
    finished: Promise.all(outcomes).then((all) =>
      all.every((outcome) => outcome === 'completed') ? 'completed' : 'cancelled',
    ),
    cancel: () => {
      pauses.forEach((pause) => pause.cancel())
      started.forEach((motion) => motion.cancel())
    },
  }
}

/** Runs effects together; finishes when they all have. */
export function all(motions: Motion[]): Motion {
  return {
    finished: Promise.all(motions.map((motion) => motion.finished)).then((outcomes) =>
      outcomes.every((outcome) => outcome === 'completed') ? 'completed' : 'cancelled',
    ),
    cancel: () => motions.forEach((motion) => motion.cancel()),
  }
}

/** Starts an effect after a pause, as one cancellable Motion. */
export function after(ms: number, effect: () => Motion): Motion {
  const pause = wait(ms)
  let started: Motion | undefined

  return {
    finished: pause.finished.then((outcome) => {
      if (outcome === 'cancelled') return 'cancelled'
      started = effect()
      return started.finished
    }),
    cancel: () => {
      pause.cancel()
      started?.cancel()
    },
  }
}
