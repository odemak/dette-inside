import { expect, test } from 'vitest'
import {
  cellarSlotPlacements,
  ceilingWrapperPlacements,
  deskSlotPlacements,
  fireWrapperPlacements,
  fridgeSlotPlacements,
  slotPose,
} from './slot-layout'

const capacities = { desk: 3, fridge: 5, ceiling: 4, fire: 4, cellar: 5 }

test('centres one to three desk cards', () => {
  expect(deskSlotPlacements(1)).toEqual([{ x: 84, y: 0 }])
  expect(deskSlotPlacements(2)).toEqual([
    { x: 42, y: 0 },
    { x: 126, y: 0 },
  ])
  expect(deskSlotPlacements(3)).toEqual([
    { x: 0, y: 0 },
    { x: 84, y: 0 },
    { x: 168, y: 0 },
  ])
})

test('centres one to three fire wrappers on the middle row', () => {
  expect(fireWrapperPlacements(1)).toEqual([{ x: 56, y: 28 }])
  expect(fireWrapperPlacements(2)).toEqual([
    { x: 28, y: 28 },
    { x: 84, y: 28 },
  ])
  expect(fireWrapperPlacements(3)).toEqual([
    { x: 0, y: 28 },
    { x: 56, y: 28 },
    { x: 112, y: 28 },
  ])
})

test('balances four to six fire wrappers over two rows', () => {
  expect(fireWrapperPlacements(4)).toEqual([
    { x: 28, y: 0 },
    { x: 84, y: 0 },
    { x: 28, y: 56 },
    { x: 84, y: 56 },
  ])
  expect(fireWrapperPlacements(5)).toEqual([
    { x: 28, y: 0 },
    { x: 84, y: 0 },
    { x: 0, y: 56 },
    { x: 56, y: 56 },
    { x: 112, y: 56 },
  ])
  expect(fireWrapperPlacements(6)).toEqual([
    { x: 0, y: 0 },
    { x: 56, y: 0 },
    { x: 112, y: 0 },
    { x: 0, y: 56 },
    { x: 56, y: 56 },
    { x: 112, y: 56 },
  ])
})

test('centres one to four ceiling wrappers', () => {
  expect(ceilingWrapperPlacements(1)).toEqual([{ x: 96, y: 0 }])
  expect(ceilingWrapperPlacements(2)).toEqual([
    { x: 64, y: 0 },
    { x: 128, y: 0 },
  ])
  expect(ceilingWrapperPlacements(3)).toEqual([
    { x: 32, y: 0 },
    { x: 96, y: 0 },
    { x: 160, y: 0 },
  ])
  expect(ceilingWrapperPlacements(4)).toEqual([
    { x: 0, y: 0 },
    { x: 64, y: 0 },
    { x: 128, y: 0 },
    { x: 192, y: 0 },
  ])
})

test('keeps fridge and cellar cards on their predefined grid positions', () => {
  expect(fridgeSlotPlacements(5)).toEqual([
    { x: 39, y: 22 },
    { x: 87, y: 22 },
    { x: 39, y: 86 },
    { x: 87, y: 86 },
    { x: 39, y: 150 },
  ])
  expect(cellarSlotPlacements(5)).toEqual([
    { x: 40, y: 11 },
    { x: 88, y: 11 },
    { x: 40, y: 75 },
    { x: 88, y: 75 },
    { x: 88, y: 139 },
  ])
})

test('derives trip poses from the same zone layout as visible slots', () => {
  expect(slotPose({ zone: 'desk', index: 2 }, capacities)).toMatchObject({
    x: 614,
    y: 545,
    width: 60,
    height: 90,
    rotateX: 60,
    originX: -54,
  })
  expect(slotPose({ zone: 'fridge', index: 4 }, capacities)).toMatchObject({
    x: 251,
    y: 368,
    width: 32,
    height: 48,
    rotateY: 45,
    originX: 106,
    originY: -20.5,
  })
  expect(slotPose({ zone: 'fire', index: 0 }, capacities)).toMatchObject({
    x: 516,
    y: 344,
    width: 32,
    height: 48,
  })
})
