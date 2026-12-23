/** Finds the rendered card of a debt in its slot (scene contract for anim/). */
export function debtCardElement(debtId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-debt-id="${CSS.escape(debtId)}"]`)
}

/** The two appendages of a fire debt's burn gauge, bar first (scene contract). */
export function fireGaugeElements(debtId: string): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-fire-gauge="${CSS.escape(debtId)}"]`)]
}

/** The whole burn gauge of a fire debt, scaled around its card's centre. */
export function fireGaugeRoot(debtId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-fire-gauge-root="${CSS.escape(debtId)}"]`)
}

/** The freezing gauge over the fridge door, when shown. */
export function fridgeGaugeElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.fridge-gauge')
}
