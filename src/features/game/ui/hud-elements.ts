/** The HUD's score value: the target of score effects (UI contract for the director). */
export function hudScoreElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-hud="score"] .score-module__value')
}

/** Where score effects land: the right edge of the score line, at the value's height. */
export function hudScoreLandingPoint(): { x: number; y: number } | null {
  const value = hudScoreElement()
  const line = value?.parentElement
  if (!value || !line) return null
  const valueRect = value.getBoundingClientRect()
  return { x: line.getBoundingClientRect().right, y: valueRect.top + valueRect.height / 2 }
}
