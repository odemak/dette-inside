import type { Attachment } from 'svelte/attachments'

/**
 * Calls `onOutside` on a pointer press outside the element, to close a menu or
 * a popup on a click elsewhere. Opt-in: attach it only where a click outside
 * should close (the toolbar's audio menu), never on a modal by default.
 */
export function closeOnOutsideClick(onOutside: () => void): Attachment<HTMLElement> {
  return (element) => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !element.contains(event.target)) onOutside()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }
}
