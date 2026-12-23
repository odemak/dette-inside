import { expect, test } from 'vitest'
import { levelAppearance, maxCanvasResolution, zoomLevels } from './zoom-levels'

test('takes the largest canvas of either orientation, in device pixels', () => {
  expect(maxCanvasResolution(1120, 640, 2)).toBe(2)
  expect(maxCanvasResolution(640, 1120, 2)).toBe(2)
})

test('stays within the largest bitmap iOS draws', () => {
  expect(maxCanvasResolution(5120, 2880, 2)).toBeCloseTo(Math.sqrt((4096 * 4096) / (1120 * 720)))
})

test('steps the zoom up, one step short of the end', () => {
  expect(zoomLevels(1).map(({ zoom }) => zoom)).toEqual([1, 2, 4, 8, 16, 32])
  expect(zoomLevels(1, 4).map(({ zoom }) => zoom)).toEqual([1, 4, 16])
})

test('keeps the part still visible around the zoom centre, at the full pixel size', () => {
  expect(zoomLevels(1.5)[2]).toEqual({
    zoom: 4,
    x: 420,
    y: 408,
    width: 280,
    height: 180,
    pixelWidth: 1680,
    pixelHeight: 1080,
  })
})

test('shows a level once the screen needs all its pixels', () => {
  const [whole, , quarter] = zoomLevels(2)
  expect(levelAppearance(whole, 2, 1)).toBe(0)
  expect(levelAppearance(quarter, 2, 2)).toBeCloseTo(3 / 99)
  expect(levelAppearance(quarter, 2, 1)).toBeCloseTo(7 / 99)
  expect(levelAppearance(zoomLevels(2).at(-1)!, 2, 0.5)).toBe(1)
})
