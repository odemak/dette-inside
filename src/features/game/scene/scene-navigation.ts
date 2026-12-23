/**
 * Arrow-key navigation over the scene, with one rule and no map of the room:
 * an arrow leads to the closest target on screen on that side. So it does
 * nothing only when nothing lies that way.
 */

export type Direction = 'up' | 'down' | 'left' | 'right'

/** A target's place on screen: its centre and size. */
export type Box = { x: number; y: number; width: number; height: number }

/** The index of the target an arrow leads to from `from`, or -1. */
export function closestInDirection(
  from: Box,
  targets: readonly Box[],
  direction: Direction,
): number {
  const isHorizontal = direction === 'left' || direction === 'right'
  const sign = direction === 'right' || direction === 'down' ? 1 : -1
  // Perspective tilts the rows: less than half a slot away is the same row or column.
  const minimum = (isHorizontal ? from.width : from.height) / 2

  let closest = -1
  let closestCost = Infinity
  targets.forEach((target, index) => {
    const along = sign * (isHorizontal ? target.x - from.x : target.y - from.y)
    const aside = Math.abs(isHorizontal ? target.y - from.y : target.x - from.x)
    if (along < minimum) return
    // A target more aside than ahead comes after every one that is ahead.
    const cost = along + 2 * aside + (aside > along ? 1e6 : 0)
    if (cost < closestCost) {
      closest = index
      closestCost = cost
    }
  })
  return closest
}
