import { zoneCapacity, zoneIds, type Ruleset, type ZoneId } from '../engine'

export type SlotPlacement = { x: number; y: number }

export type SlotCapacities = Record<ZoneId, number>

/** Builds one value per zone, e.g. slot capacities or slot assignments. */
export function mapZones<T>(value: (zone: ZoneId) => T): Record<ZoneId, T> {
  return Object.fromEntries(zoneIds.map((zone) => [zone, value(zone)])) as Record<ZoneId, T>
}

/** Slot count of every zone for one ruleset. */
export function slotCapacities(ruleset: Ruleset): SlotCapacities {
  return mapZones((zone) => zoneCapacity(ruleset, zone))
}

export type SlotReference = { zone: ZoneId; index: number }

/** A card pose calibrated in the 1120 × 720 game canvas. */
export type SlotPose = {
  x: number
  y: number
  width: number
  height: number
  rotateX: number
  rotateY: number
  rotateZ: number
  scale: number
  originX: number
  originY: number
}

/** Shared, front-facing pose used while a selected debt awaits a destination. */
export const movingDebtCardFocusPose: SlotPose = {
  x: 530,
  y: 480,
  width: 60,
  height: 90,
  rotateX: 0,
  rotateY: 0,
  rotateZ: 0,
  scale: 1.2,
  originX: 30,
  originY: 45,
}

/** Occupies the fridge's fourth visual row while preserving its slot perspective. */
export const fridgeControlLayout = { x: 32, y: 212, width: 96, height: 32 }

/**
 * Freezing gauge over the fridge door, in the fridge plane. Approximate, to be
 * calibrated: canvas position (350, 220) from the brief, minus the plane origin.
 */
export const fridgeGaugeLayout = { x: 138, y: 10, width: 28, height: 200 }

/**
 * Anchor of the flat zones' name headers, in canvas units: horizontally
 * centred on the zone's slots, above them (below for the ceiling, whose ropes
 * come from the top), on a light part of the room so the grey-brown text
 * reads (the fire's on the mantelpiece, just above the arch). Measured from the rendered slot
 * bounds. The fridge and cellar headers sit inside their zone instead, to
 * follow its perspective.
 */
export const flatZoneHeaderLayouts = {
  ceiling: { x: 560, y: 224, side: 'below' },
  fire: { x: 560, y: 321, side: 'above' },
  desk: { x: 560, y: 553, side: 'above' },
} as const satisfies Partial<Record<ZoneId, { x: number; y: number; side: 'above' | 'below' }>>

type Row = { count: number; y: number }

type ZoneLayout = {
  x: number
  y: number
  width: number
  height: number
  cardWidth: number
  cardHeight: number
  rotateX: number
  rotateY: number
  rotateZ: number
  scale: number
  originX: number
  originY: number
}

export const sceneCamera = { perspective: 960, originX: 560, originY: 400 }

/**
 * Canvas positions and transforms shared by the rendered scene and MovingDebtCard.
 * Origins are local to each zone.
 */
export const sceneZoneLayouts: Record<ZoneId, ZoneLayout> = {
  desk: {
    x: 446,
    y: 545,
    width: 228,
    height: 90,
    cardWidth: 60,
    cardHeight: 90,
    rotateX: 60,
    rotateY: 0,
    rotateZ: 0,
    scale: 1,
    originX: 114,
    originY: 45,
  },
  fridge: {
    x: 212,
    y: 218,
    width: 145,
    height: 259,
    cardWidth: 32,
    cardHeight: 48,
    rotateX: 0,
    rotateY: 45,
    rotateZ: 0,
    scale: 1.01,
    originX: 145,
    originY: 129.5,
  },
  ceiling: {
    x: 448,
    y: 128,
    width: 224,
    height: 80,
    cardWidth: 32,
    cardHeight: 48,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scale: 1,
    originX: 112,
    originY: 40,
  },
  fire: {
    x: 472,
    y: 344,
    width: 176,
    height: 104,
    cardWidth: 32,
    cardHeight: 48,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scale: 1,
    originX: 88,
    originY: 52,
  },
  cellar: {
    x: 789,
    y: 229,
    width: 142,
    height: 244,
    cardWidth: 32,
    cardHeight: 48,
    rotateX: 0,
    rotateY: -45,
    rotateZ: 0,
    scale: 0.99,
    originX: 0,
    originY: 122,
  },
}

/** Creates one index per visual slot required by a zone capacity. */
export function slotIndices(capacity: number): number[] {
  return Array.from({ length: capacity }, (_, index) => index)
}

/** Centres a row of equally spaced layout wrappers in its available width. */
function rowPlacements(row: Row, width: number, itemWidth: number, gap: number): SlotPlacement[] {
  const rowWidth = row.count * itemWidth + (row.count - 1) * gap
  const startX = (width - rowWidth) / 2

  return slotIndices(row.count).map((index) => ({
    x: startX + index * (itemWidth + gap),
    y: row.y,
  }))
}

/** Centres one to three desk cards in the fixed 228px-wide desk layout. */
export function deskSlotPlacements(capacity: number): SlotPlacement[] {
  return rowPlacements({ count: capacity, y: 0 }, 228, 60, 24)
}

/** Keeps fridge cards in their fixed two-column grid. */
export function fridgeSlotPlacements(capacity: number): SlotPlacement[] {
  return twoColumnPlacements(capacity, 39, 22)
}

/** Centres one to four ceiling wrappers in their fixed 224px row. */
export function ceilingWrapperPlacements(capacity: number): SlotPlacement[] {
  return rowPlacements({ count: capacity, y: 0 }, 224, 32, 32)
}

/**
 * Places fire wrappers in the fixed 160 × 104 usable area. Small capacities
 * use its central row; larger capacities use two balanced rows.
 */
export function fireWrapperPlacements(capacity: number): SlotPlacement[] {
  const rows: Row[] =
    capacity <= 3
      ? [{ count: capacity, y: 28 }]
      : [
          { count: Math.floor(capacity / 2), y: 0 },
          { count: Math.ceil(capacity / 2), y: 56 },
        ]

  return rows.flatMap((row) => rowPlacements(row, 160, 48, 8))
}

/** Keeps cellar cards in their fixed grid, with an odd final card on the right. */
export function cellarSlotPlacements(capacity: number): SlotPlacement[] {
  const placements = twoColumnPlacements(capacity, 40, 11)

  if (capacity % 2 !== 0 && placements.length > 0) {
    placements[placements.length - 1].x = 88
  }

  return placements
}

/** Returns a card's local slot placement, excluding its containing zone transform. */
export function slotPlacements(zone: ZoneId, capacity: number): SlotPlacement[] {
  switch (zone) {
    case 'desk':
      return deskSlotPlacements(capacity)
    case 'fridge':
      return fridgeSlotPlacements(capacity)
    case 'ceiling':
      return ceilingWrapperPlacements(capacity).map(({ x, y }) => ({ x, y: y + 32 }))
    case 'fire':
      return fireWrapperPlacements(capacity).map(({ x, y }) => ({ x: x + 16, y }))
    case 'cellar':
      return cellarSlotPlacements(capacity)
  }
}

/** Derives a direct flight-layer pose from the same layout as the rendered slot. */
export function slotPose(reference: SlotReference, capacities: SlotCapacities): SlotPose {
  const layout = sceneZoneLayouts[reference.zone]
  const placement = slotPlacements(reference.zone, capacities[reference.zone])[reference.index]

  if (placement === undefined) {
    throw new Error(`Unknown ${reference.zone} slot ${reference.index + 1}.`)
  }

  return {
    x: layout.x + placement.x,
    y: layout.y + placement.y,
    width: layout.cardWidth,
    height: layout.cardHeight,
    rotateX: layout.rotateX,
    rotateY: layout.rotateY,
    rotateZ: layout.rotateZ,
    scale: layout.scale,
    originX: layout.originX - placement.x,
    originY: layout.originY - placement.y,
  }
}

function twoColumnPlacements(capacity: number, startX: number, startY: number): SlotPlacement[] {
  return slotIndices(capacity).map((index) => ({
    x: startX + (index % 2) * 48,
    y: startY + Math.floor(index / 2) * 64,
  }))
}
