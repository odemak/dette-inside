import { expect, test } from 'vitest'
import { moveZoom } from './scene-zoom'

const view = { width: 800, height: 400 }
const centre = { x: 400, y: 200 }

test('zooms around the fingers, up to twice the size', () => {
  const zoom = moveZoom({ scale: 1, x: 0, y: 0 }, centre, centre, 1.5, view)
  expect(zoom).toEqual({ scale: 1.5, x: -200, y: -100 })
  expect(moveZoom(zoom, centre, centre, 10, view)).toEqual({ scale: 2, x: -400, y: -200 })
})

test('never shows beyond the scene', () => {
  const zoom = { scale: 2, x: -400, y: -200 }
  expect(moveZoom(zoom, centre, { x: 5000, y: -5000 }, 1, view)).toEqual({
    scale: 2,
    x: 0,
    y: -400,
  })
  expect(moveZoom(zoom, centre, { x: 0, y: 0 }, 0.1, view)).toMatchObject({ scale: 1 })
})
