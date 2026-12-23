import { directionKeys } from '../features/game/scene/scene-keyboard'

/**
 * In the dialog on top, the arrows (or Z Q S D) move the focus like Tab and
 * Shift+Tab, round and round. A slider keeps left and right for its value.
 */
export function moveDialogFocus(event: KeyboardEvent) {
  const direction = directionKeys[event.code]
  if (direction === undefined || event.ctrlKey || event.metaKey || event.altKey) return
  const dialog = [...document.querySelectorAll('[aria-modal="true"]')]
    .filter((candidate) => !candidate.closest('[inert]'))
    .at(-1)
  if (!dialog) return

  const isSideways = direction === 'left' || direction === 'right'
  const focused = document.activeElement
  if (isSideways && focused?.matches('input[type="range"]')) return

  event.preventDefault()
  const controls = [...dialog.querySelectorAll<HTMLElement>('button, input, a[href]')].filter(
    (control) => !control.matches(':disabled'),
  )
  const index = controls.findIndex((control) => control === focused)
  const isForward = direction === 'right' || direction === 'down'
  const next = index < 0 ? 0 : index + (isForward ? 1 : -1)
  controls.at(next % controls.length)?.focus()
}
