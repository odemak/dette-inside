import { zoneIds, type ZoneId } from '../engine'
import { closestInDirection, type Box, type Direction } from './scene-navigation'

/**
 * The keyboard's side of the scene: its keys, and the slots as DOM elements.
 * Where an arrow leads is `scene-navigation`'s job.
 */

/**
 * Arrows, and Z Q S D by physical position (`KeyboardEvent.code`), so they
 * are W A S D on QWERTY. Only the arrows are shown to the player.
 */
export const directionKeys: Readonly<Record<string, Direction>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
}

/** Opens or closes the fridge door, whatever has the focus. */
export const fridgeDoorKey = 'F'

/** Space and Enter press the focused target, like a click. */
export function isPressKey(event: KeyboardEvent): boolean {
  return event.code === 'Space' || event.key === 'Enter'
}

/**
 * The slots that can take the focus, zone after zone in this order, each in
 * reading order. Only slots: the fridge door has its own key.
 */
export function focusableSlots(
  room: HTMLElement,
  zones: readonly ZoneId[] = zoneIds,
): HTMLElement[] {
  return zones.flatMap((zone) => [
    ...room.querySelectorAll<HTMLElement>(`.${zone}-slot .debt-slot:not([aria-disabled='true'])`),
  ])
}

/** The slot an arrow leads to from `slot`, if any. */
export function slotInDirection(
  room: HTMLElement,
  slot: HTMLElement,
  direction: Direction,
): HTMLElement | undefined {
  const slots = focusableSlots(room).filter((candidate) => candidate !== slot)
  return slots[closestInDirection(boxOf(slot), slots.map(boxOf), direction)]
}

function boxOf(element: HTMLElement): Box {
  const { x, y, width, height } = element.getBoundingClientRect()
  return { x: x + width / 2, y: y + height / 2, width, height }
}

/**
 * What the keyboard focus is on, for Space and Enter and the hint bar: a card
 * to pick, a legal slot, or `other` outside the slots (a "?" button, the
 * toolbar). Null without focus, or on a slot that has become inactive.
 */
export type FocusedTarget = 'card' | 'legal-slot' | 'other' | null

export function focusedTarget(): FocusedTarget {
  const element = document.activeElement
  if (!(element instanceof HTMLElement) || element === document.body) return null
  if (!element.matches('.debt-slot')) return 'other'
  if (element.getAttribute('aria-disabled') === 'true') return null
  return element.matches('.debt-slot--legal-target') ? 'legal-slot' : 'card'
}

/** The debt on the focused slot, if any. */
export function focusedDebtId(): string | null {
  const element = document.activeElement
  if (!(element instanceof HTMLElement) || !element.matches('.debt-slot')) return null
  return element.querySelector<HTMLElement>('[data-debt-id]')?.dataset.debtId ?? null
}
