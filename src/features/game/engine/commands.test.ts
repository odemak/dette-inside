import { expect, test } from 'vitest'
import { cmd } from './commands'

test('keeps persisted command codes stable', () => {
  expect(cmd).toEqual({
    moveDebt: 'm',
    setFridgeDoor: 'f',
    endTurn: 'e',
  })
  expect(Object.isFrozen(cmd)).toBe(true)
})
