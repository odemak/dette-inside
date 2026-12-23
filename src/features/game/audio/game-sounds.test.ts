import { expect, test } from 'vitest'
import { gameSounds } from './game-sounds'

test.each(Object.entries(gameSounds))('gives %s a file and a volume in [0, 1]', (_sound, spec) => {
  expect(spec.file).not.toBe('')
  expect(spec.volume).toBeGreaterThan(0)
  expect(spec.volume).toBeLessThanOrEqual(1)
})
