import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Motion } from './motion'
import { after, all, stagger, wait } from './sequence'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

/** A Motion that completes when the test says so, and settles when cancelled. */
function controlledMotion() {
  let settle: (outcome: 'completed' | 'cancelled') => void = () => undefined
  let cancelled = false
  const motion: Motion = {
    finished: new Promise((resolve) => {
      settle = resolve
    }),
    cancel: () => {
      cancelled = true
      settle('cancelled')
    },
  }
  return { motion, complete: () => settle('completed'), isCancelled: () => cancelled }
}

test('waits, or settles as cancelled', async () => {
  const pause = wait(100)
  vi.advanceTimersByTime(100)
  await expect(pause.finished).resolves.toBe('completed')

  const cancelled = wait(100)
  cancelled.cancel()
  await expect(cancelled.finished).resolves.toBe('cancelled')
})

test('starts each effect after its gap and finishes with the last one', async () => {
  const effects = [controlledMotion(), controlledMotion(), controlledMotion()]
  const startedAt: number[] = []
  const sequence = stagger(effects, 80, (effect) => {
    startedAt.push(Date.now())
    return effect.motion
  })

  await vi.advanceTimersByTimeAsync(160)
  expect(startedAt.map((time) => time - startedAt[0])).toEqual([0, 80, 160])

  effects.forEach((effect) => effect.complete())
  await expect(sequence.finished).resolves.toBe('completed')
})

test('cancels started effects and skips the remaining ones', async () => {
  const effects = [controlledMotion(), controlledMotion()]
  const startEffect = vi.fn((effect: (typeof effects)[number]) => effect.motion)
  const sequence = stagger(effects, 80, startEffect)

  await vi.advanceTimersByTimeAsync(0)
  sequence.cancel()
  await vi.advanceTimersByTimeAsync(200)

  expect(startEffect).toHaveBeenCalledTimes(1)
  expect(effects[0].isCancelled()).toBe(true)
  await expect(sequence.finished).resolves.toBe('cancelled')
})

test('runs effects together and starts one after a pause', async () => {
  const first = controlledMotion()
  const second = controlledMotion()
  const startSecond = vi.fn(() => second.motion)
  const together = all([first.motion, after(50, startSecond)])

  await vi.advanceTimersByTimeAsync(49)
  expect(startSecond).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(startSecond).toHaveBeenCalledTimes(1)

  first.complete()
  second.complete()
  await expect(together.finished).resolves.toBe('completed')
})
