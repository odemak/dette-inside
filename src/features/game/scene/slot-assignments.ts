import { zoneIds, type Debt, type ZoneId } from '../engine'
import { mapZones, type SlotCapacities, type SlotReference } from './slot-layout'

export type SceneSlotAssignments = Record<ZoneId, Array<string | undefined>>
export type SceneZoneDebtIds = Record<ZoneId, readonly string[]>

/**
 * Retains known visual positions while assigning newly visible debts to the
 * first free slot. This intentionally affects presentation only.
 */
export function reconcileSceneSlotAssignments(
  assignments: SceneSlotAssignments,
  debtIds: SceneZoneDebtIds,
  capacities: SlotCapacities,
): SceneSlotAssignments {
  return mapZones((zone) => reconcileZone(assignments[zone], debtIds[zone], capacities[zone]))
}

/** Moves one visual debt assignment without changing the engine's zone ordering. */
export function assignDebtToSceneSlot(
  assignments: SceneSlotAssignments,
  debtId: string,
  target: SlotReference,
): SceneSlotAssignments {
  const targetSlots = assignments[target.zone]
  if (!Number.isInteger(target.index) || target.index < 0 || target.index >= targetSlots.length) {
    throw new Error(`Unknown scene slot ${target.zone}:${target.index}.`)
  }

  const occupiedDebtId = targetSlots[target.index]

  if (occupiedDebtId !== undefined && occupiedDebtId !== debtId) {
    throw new Error(`Scene slot ${target.zone}:${target.index} is already assigned.`)
  }

  const next = copyAssignments(assignments)
  for (const zone of zoneIds) {
    next[zone] = next[zone].map((id) => (id === debtId ? undefined : id))
  }
  next[target.zone][target.index] = debtId
  return next
}

/** Finds the visual slot currently assigned to a debt. */
export function findDebtSlot(
  assignments: SceneSlotAssignments,
  debtId: string,
): SlotReference | null {
  for (const zone of zoneIds) {
    const index = assignments[zone].indexOf(debtId)
    if (index !== -1) return { zone, index }
  }
  return null
}

/** Resolves assigned debt IDs against the authoritative zone debts. */
export function assignedSlotDebts(
  slots: ReadonlyArray<string | undefined>,
  debts: readonly Debt[],
): Array<Debt | undefined> {
  const debtsById = new Map(debts.map((debt) => [debt.id, debt]))
  return slots.map((debtId) => (debtId === undefined ? undefined : debtsById.get(debtId)))
}

function reconcileZone(
  previous: Array<string | undefined>,
  debtIds: readonly string[],
  capacity: number,
): Array<string | undefined> {
  const visibleDebtIds = new Set(debtIds)
  const retainedDebtIds = new Set<string>()
  const next = Array.from({ length: capacity }, (_, index) => {
    const debtId = previous[index]
    if (debtId === undefined || !visibleDebtIds.has(debtId) || retainedDebtIds.has(debtId)) {
      return undefined
    }

    retainedDebtIds.add(debtId)
    return debtId
  })

  for (const debtId of debtIds) {
    if (retainedDebtIds.has(debtId)) continue

    const index = next.findIndex((assignedDebtId) => assignedDebtId === undefined)
    if (index === -1) throw new Error('Scene slots cannot contain every engine debt.')

    next[index] = debtId
  }

  return next
}

function copyAssignments(assignments: SceneSlotAssignments): SceneSlotAssignments {
  return mapZones((zone) => [...assignments[zone]])
}
