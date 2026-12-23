import { expect, test } from 'vitest'
import { calculateCanvasLayout } from './canvas-layout'

test('keeps the full target zone visible in a square viewport', () => {
  expect(calculateCanvasLayout(720, 720)).toEqual({
    scale: 1,
    width: 1120,
    height: 720,
    left: -200,
    top: 0,
  })
})

test('fits the full target zone at its widest ideal ratio', () => {
  expect(calculateCanvasLayout(1120, 640)).toEqual({
    scale: 1,
    width: 1120,
    height: 720,
    left: 0,
    top: -80,
  })
})

test('uses only the vertical reserve to cover the widest viewport', () => {
  expect(calculateCanvasLayout(1120, 512)).toEqual({
    scale: 1,
    width: 1120,
    height: 720,
    left: 0,
    top: -128,
  })
})
