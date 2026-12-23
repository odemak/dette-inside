import { expect, test } from 'vitest'
import {
  assignDebtToSceneSlot,
  findDebtSlot,
  reconcileSceneSlotAssignments,
} from './slot-assignments'
import { mapZones } from './slot-layout'

const capacities = { desk: 3, fridge: 5, ceiling: 4, fire: 4, cellar: 5 }

test('keeps surviving fire debts in their assigned visual slots', () => {
  const assignments = reconcileSceneSlotAssignments(
    mapZones(() => []),
    {
      desk: [],
      fridge: [],
      ceiling: [],
      fire: ['f1', 'f2', 'f3'],
      cellar: [],
    },
    capacities,
  )
  const afterBurn = reconcileSceneSlotAssignments(
    assignments,
    {
      desk: [],
      fridge: [],
      ceiling: [],
      fire: ['f1', 'f3'],
      cellar: [],
    },
    capacities,
  )

  expect(afterBurn.fire).toEqual(['f1', undefined, 'f3', undefined])
})

test('records the exact target selected in the scene independently of engine ordering', () => {
  const assignments = reconcileSceneSlotAssignments(
    mapZones(() => []),
    {
      desk: ['d1'],
      fridge: ['f1'],
      ceiling: [],
      fire: [],
      cellar: [],
    },
    capacities,
  )

  const moved = assignDebtToSceneSlot(assignments, 'd1', { zone: 'fridge', index: 3 })

  expect(moved.desk).toEqual([undefined, undefined, undefined])
  expect(moved.fridge).toEqual(['f1', undefined, undefined, 'd1', undefined])
})

test('finds the visual slot of a debt', () => {
  const assignments = reconcileSceneSlotAssignments(
    mapZones(() => []),
    { desk: ['d1', 'd2'], fridge: [], ceiling: [], fire: ['f1'], cellar: [] },
    capacities,
  )

  expect(findDebtSlot(assignments, 'd2')).toEqual({ zone: 'desk', index: 1 })
  expect(findDebtSlot(assignments, 'f1')).toEqual({ zone: 'fire', index: 0 })
  expect(findDebtSlot(assignments, 'missing')).toBeNull()
})
