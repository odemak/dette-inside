import { expect, test } from 'vitest'
import { directionKeys } from './scene-keyboard'

test('moves with the arrows and with Z Q S D by physical position', () => {
  expect(directionKeys).toEqual({
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
  })
})
