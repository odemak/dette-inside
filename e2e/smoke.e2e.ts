import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/** Collects page errors, failed requests and console errors or warnings. */
function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
  })
  page.on('console', (message) => {
    // Failed requests are reported above with their URL.
    if (message.text().startsWith('Failed to load resource')) return
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })
  return problems
}

/** Starts a run; the tutorial stays off unless a test is about it. */
async function startPlay(page: Page, mode = 'Classique', { tutorial = false } = {}) {
  await page.goto('/')
  if (!tutorial) {
    await page.evaluate(() =>
      localStorage.setItem('dette-inside.settings', JSON.stringify({ showTutorial: false })),
    )
    await page.reload()
  }
  await page.getByRole('button', { name: mode }).click()
  await page.getByRole('button', { name: 'Lancer la partie' }).click()
  // The opening hand is dealt after the scene entrance; input waits for it.
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })
}

/** Picks the first desk card and places it in the preferred zone if legal, else the first legal one. */
async function placeDeskCard(page: Page, preferredZone?: string) {
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 10_000,
  })
  await page.locator('.desk-slot .debt-slot:has(.debt-slot__card)').first().click({ force: true })
  // Legal slots show at once but accept clicks only once the card is held.
  const anyTarget = page.locator('.debt-slot--legal-target:not([aria-disabled="true"])')
  await expect(anyTarget.first()).toBeVisible()
  const preferred = page.locator(
    `.${preferredZone}-slot .debt-slot--legal-target:not([aria-disabled="true"])`,
  )
  const target = preferredZone && (await preferred.count()) > 0 ? preferred : anyTarget
  await target.first().click({ force: true })
  await page.waitForTimeout(700)
}

async function endTurn(page: Page) {
  await expect(page.getByRole('button', { name: 'Fin du tour' })).toBeEnabled()
  await page.getByRole('button', { name: 'Fin du tour' }).click()
}

test('plays several turns without errors', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)

  for (let turn = 0; turn < 4; turn += 1) {
    for (let card = 0; card < 3; card += 1) await placeDeskCard(page)
    await expect(page.locator('.desk-slot .debt-slot__card')).toHaveCount(0)
    await endTurn(page)
    // A turn resolves zone by zone, slot by slot, before dealing: allow its time.
    await expect(page.locator('.desk-slot .debt-slot__card')).toHaveCount(3, { timeout: 15_000 })
    await expect(page.locator('[data-hud="turns"] .score-module__value')).toHaveText(`${turn + 2}`)
    // A mouse player gets no focus at the turn start.
    await expect(page.locator(':focus')).toHaveCount(0)
  }

  expect(problems).toEqual([])
})

test('opens and closes the fridge', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)

  await page.locator('.fridge-control').click()
  await expect(page.locator('.fridge-control')).toHaveText('Fermer')
  await page.locator('.fridge-control').click()
  await expect(page.locator('.fridge-control')).toHaveText('Ouvrir')

  expect(problems).toEqual([])
})

test('places the HUD as a column on wide screens and a row on narrow ones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await startPlay(page)
  const wide = await page.locator('.hud').boundingBox()
  expect(wide).toMatchObject({ x: 0, y: 108 })
  expect(wide?.height).toBeGreaterThan(wide?.width ?? 0)
  await expect(page.locator('.hud-logo')).toBeVisible()

  await page.setViewportSize({ width: 640, height: 900 })
  // Below 1:1, the frame stops at a square, centred: the HUD stays at its top.
  const frame = await page.locator('.app-frame').boundingBox()
  expect(frame).toMatchObject({ y: 130, height: 640 })
  const narrow = await page.locator('.hud').boundingBox()
  expect(narrow?.y).toBe(frame?.y)
  expect(narrow?.width).toBeGreaterThan(narrow?.height ?? 0)
  await expect(page.locator('.hud-logo')).toBeVisible()
})

test('burns debts, removes their cards and updates the score', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)

  for (let turn = 0; turn < 4; turn += 1) {
    for (let card = 0; card < 3; card += 1) await placeDeskCard(page, 'fire')
    await endTurn(page)
  }

  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 10_000,
  })
  await expect(page.locator('[data-hud="score"] .score-module__value')).not.toHaveText('0')
  expect(problems).toEqual([])
})

test('cancels a selection by clicking elsewhere or pressing Escape', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)
  const deskCards = page.locator('.desk-slot .debt-slot__card')
  const heldTarget = page.locator('.debt-slot--legal-target:not([aria-disabled="true"])')

  for (const cancel of [() => page.mouse.click(1200, 400), () => page.keyboard.press('Escape')]) {
    await deskCards.first().click({ force: true })
    await expect(heldTarget.first()).toBeVisible()
    await expect(deskCards).toHaveCount(2)
    await cancel()
    await expect(page.locator('.moving-debt-card')).toHaveCount(0)
    await expect(deskCards).toHaveCount(3)
  }

  expect(problems).toEqual([])
})

test('enables the end of turn only once the desk is empty', async ({ page }) => {
  await startPlay(page)
  const endTurnButton = page.getByRole('button', { name: 'Fin du tour' })

  await expect(endTurnButton).toBeDisabled()
  for (let card = 0; card < 3; card += 1) await placeDeskCard(page)
  await expect(endTurnButton).toBeEnabled()
})

test('returns a held cellar card to its slot when the turn ends', async ({ page }) => {
  await startPlay(page)
  for (let card = 0; card < 3; card += 1) await placeDeskCard(page, 'cellar')
  await expect(page.locator('.cellar-slot .debt-slot__card')).toHaveCount(3)

  await page.locator('.cellar-slot .debt-slot:has(.debt-slot__card)').first().click({ force: true })
  // Held once its free legal targets accept clicks.
  await expect(
    page.locator('.debt-slot--legal-target:not([aria-disabled="true"])').first(),
  ).toBeVisible()
  await endTurn(page)

  await expect(page.locator('[data-hud="turns"] .score-module__value')).toHaveText('2')
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })
  await expect(page.locator('.moving-debt-card')).toHaveCount(0)
  await expect(page.locator('.cellar-slot .debt-slot__card')).toHaveCount(3)
})

test('starts an express run and shows its turn limit', async ({ page }) => {
  await startPlay(page, 'Express')
  await expect(page.locator('[data-hud="turns"] .score-module__value')).toHaveText('1/20')
})

test('cannot start the daily challenge yet', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Défi du jour' }).click()
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeDisabled()
})

test('pauses, resumes and leaves the run from the settings button', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)
  const pauseMenu = page.getByRole('dialog', { name: 'Pause' })

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await expect(pauseMenu).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reprendre la partie' })).toBeFocused()
  await page.getByRole('button', { name: 'Reprendre la partie' }).click()
  await expect(pauseMenu).toBeHidden()

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await pauseMenu.getByRole('button', { name: 'Paramètres' }).click()
  await page.getByRole('button', { name: 'Fermer' }).click()
  await expect(pauseMenu).toBeVisible()

  await page.getByRole('button', { name: 'Sauvegarder et quitter' }).click()
  await expect(page.getByRole('button', { name: 'Reprendre la partie' })).toBeVisible()
  expect(problems).toEqual([])
})

test('deletes the saved run from the shell after a confirmation', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)
  await page.getByRole('button', { name: 'Paramètres' }).click()
  await page.getByRole('button', { name: 'Sauvegarder et quitter' }).click()
  const confirmation = page.getByRole('alertdialog', { name: 'Supprimer la sauvegarde ?' })

  // Cancel first: the safe choice keeps the run.
  await page.getByRole('button', { name: 'supprimer la sauvegarde' }).click()
  await expect(confirmation.getByRole('button', { name: 'Annuler' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(confirmation).toBeHidden()
  await expect(page.getByRole('button', { name: 'Reprendre la partie' })).toBeVisible()

  await page.getByRole('button', { name: 'supprimer la sauvegarde' }).click()
  await confirmation.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Express' })).toBeEnabled()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeVisible()
  expect(problems).toEqual([])
})

test('resumes a saved run after a reload, then abandons it', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page, 'Express')
  await placeDeskCard(page, 'cellar')
  await page.reload()

  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toHaveCount(0)
  // The modes stay visible but locked on the saved run's own.
  await expect(page.getByRole('button', { name: 'Classique' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Express' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText(/Partie en cours démarrée le \d+ \S+ \d{4}/)).toBeVisible()
  await page.getByRole('button', { name: 'Reprendre la partie' }).click()
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })
  await expect(page.locator('.desk-slot .debt-slot__card')).toHaveCount(2)
  await expect(page.locator('.cellar-slot .debt-slot__card')).toHaveCount(1)

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await page.getByRole('button', { name: 'Abandonner la partie' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Abandonner' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeEnabled()
  expect(problems).toEqual([])
})

test('shows the game-over menu, then replays without the shell', async ({ page }) => {
  const problems = watchProblems(page)
  // The finished example save without its last, blocking move to the fridge.
  const finished = JSON.parse(readFileSync('saves/finished.example.json', 'utf8'))
  const { finishedAt: _finishedAt, ...rest } = finished
  const save = { ...rest, status: 'active', commands: finished.commands.slice(0, -1) }
  await page.goto('/')
  await page.evaluate(
    (value) => localStorage.setItem('dette-inside.active-save', value),
    JSON.stringify(save),
  )
  await page.reload()
  await page.getByRole('button', { name: 'Reprendre la partie' }).click()
  await placeDeskCard(page, 'fridge')

  const gameOver = page.getByRole('dialog', { name: 'Destitution' })
  await expect(gameOver).toBeVisible({ timeout: 15_000 })
  await expect(gameOver.getByRole('button', { name: 'Rejouer' })).toBeFocused()
  await gameOver.getByRole('button', { name: 'Rejouer' }).click()

  await expect(gameOver).toBeHidden()
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })
  await expect(page.locator('.desk-slot .debt-slot__card')).toHaveCount(3)
  await expect(page.locator('[data-hud="turns"] .score-module__value')).toHaveText('1/20')
  expect(problems).toEqual([])
})

test('keeps the volume settings after a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Audio' }).click()
  await page.getByRole('button', { name: 'Musique' }).click()
  await page.getByRole('slider', { name: 'Volume FX' }).fill('0.3')
  await page.reload()

  await page.getByRole('button', { name: 'Audio' }).click()
  await expect(page.getByRole('button', { name: 'Musique' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(page.getByRole('slider', { name: 'Volume Musique' })).toBeDisabled()
  await expect(page.getByRole('slider', { name: 'Volume FX' })).toHaveValue('0.3')

  // A click outside the audio menu closes it.
  await page.mouse.click(400, 400)
  await expect(page.getByRole('slider', { name: 'Volume FX' })).toHaveCount(0)
})

test('asks before opening a freezing fridge, until told not to', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)
  const fridgeControl = page.locator('.fridge-control')
  const confirmation = page.getByRole('alertdialog', { name: 'Ouvrir le frigo ?' })

  await fridgeControl.click()
  await placeDeskCard(page, 'fridge')
  await fridgeControl.click()
  for (let card = 0; card < 2; card += 1) await placeDeskCard(page)
  await endTurn(page)
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })

  await fridgeControl.click()
  await expect(confirmation).toContainText('1/8')
  await confirmation.getByRole('button', { name: 'Annuler' }).click()
  await expect(confirmation).toBeHidden()
  await expect(fridgeControl).toHaveText('Ouvrir')

  await fridgeControl.click()
  await confirmation.getByText('Ne plus me demander').click()
  await confirmation.getByRole('button', { name: 'Ouvrir' }).click()
  await expect(fridgeControl).toHaveText('Fermer')

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await page
    .getByRole('dialog', { name: 'Pause' })
    .getByRole('button', { name: 'Paramètres' })
    .click()
  await expect(
    page.getByRole('checkbox', { name: "Confirmer l'ouverture du frigo" }),
  ).not.toBeChecked()
  expect(problems).toEqual([])
})

test('marks a special debt and the zone its trait forbids', async ({ page }) => {
  const problems = watchProblems(page)
  // Express seed 63 deals a fireproof debt first.
  const save = {
    format: 1,
    id: '00000000-0000-4000-8000-000000000063',
    status: 'active',
    mode: 'express',
    rulesetVersion: '0.0.0',
    seed: 63,
    startedAt: '2026-11-17T12:00:00.000Z',
    commands: [],
  }
  await page.goto('/')
  await page.evaluate(
    (value) => localStorage.setItem('dette-inside.active-save', value),
    JSON.stringify(save),
  )
  await page.reload()
  await page.getByRole('button', { name: 'Reprendre la partie' }).click()
  await expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', {
    timeout: 15_000,
  })

  const firstDeskSlot = page.locator('.desk-slot .debt-slot').first()
  await expect(firstDeskSlot.locator('.debt-card--trait')).toHaveCount(1)
  // The trait is described while its card is focused from the keyboard, or held.
  const traitHint = page.locator('.trait-hint')
  await expect(traitHint).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await expect(traitHint).toHaveCount(1)
  await firstDeskSlot.click({ force: true })
  await expect(traitHint).toHaveText(/^\s*Ignifugée\s*–\s*Cette dette ne peut pas aller au feu\s*$/)
  await expect(page.locator('.fire-slot .debt-slot__blocking-trait')).toHaveCount(4)
  await expect(page.locator('.fire-slot .debt-slot--legal-target')).toHaveCount(0)
  await expect(page.locator('.cellar-slot .debt-slot__blocking-trait')).toHaveCount(0)

  // Cancelled by a click on its own slot, which gets the browser's focus.
  const ceilingSlot = page.locator('.ceiling-slot .debt-slot').first()
  await expect(ceilingSlot).toHaveAttribute('aria-disabled', 'false')
  await firstDeskSlot.click({ force: true })
  await expect(page.locator('.moving-debt-card')).toHaveCount(0)
  await expect(traitHint).toHaveCount(0)

  // Placed, then clicked where it can no longer move.
  await firstDeskSlot.click({ force: true })
  await expect(ceilingSlot).toHaveAttribute('aria-disabled', 'false')
  await ceilingSlot.click({ force: true })
  await expect(page.locator('.moving-debt-card')).toHaveCount(0)
  await expect(traitHint).toHaveCount(0)
  await ceilingSlot.click({ force: true })
  await expect(traitHint).toHaveCount(0)
  expect(problems).toEqual([])
})

test('plays a move with the keyboard and opens the menu with Escape', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page)
  const focused = page.locator(':focus')
  const deskCards = page.locator('.desk-slot .debt-slot__card')
  const hints = page.locator('.play-hint:not(.trait-hint)')

  // No focus at the start of the turn: the first arrow lands on the desk's first card.
  await expect(focused).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  const firstCard = await focused.getAttribute('aria-label')
  expect(firstCard).toMatch(/^Bureau, dette de/)
  await expect(hints).toHaveText([/Entrée\s*sélectionner/, /F\s*ouvrir le frigo/])
  await page.keyboard.press('ArrowRight')
  expect(await focused.getAttribute('aria-label')).toMatch(/^Bureau, dette de/)
  // Z Q S D move too, by physical position: Q is KeyA.
  await page.keyboard.press('KeyA')
  expect(await focused.getAttribute('aria-label')).toBe(firstCard)

  // A pick sends the focus to the first legal slot: the fridge is closed, so the ceiling.
  await page.keyboard.press('Enter')
  await expect(focused).toHaveAttribute('aria-label', 'Plafond, emplacement libre')
  await expect(hints).toHaveText([/Entrée\s*valider/, /Échap\s*annuler/, /F\s*ouvrir le frigo/])
  // F opens the fridge from anywhere, and leaves the focus where it is.
  await page.keyboard.press('f')
  await expect(page.locator('.fridge-control')).toHaveText('Fermer', { timeout: 10_000 })
  await expect(hints).toContainText([/F\s*fermer le frigo/])
  await expect(focused).toHaveAttribute('aria-label', 'Plafond, emplacement libre')
  await page.keyboard.press('ArrowLeft')
  await expect(focused).toHaveAttribute('aria-label', 'Frigo, emplacement libre')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('aria-label', 'Feu, emplacement libre')
  await page.keyboard.press('Space')
  await expect(page.locator('.fire-slot .debt-slot__card')).toHaveCount(1)
  await expect(deskCards).toHaveCount(2)
  // Back on the desk's next card.
  await expect(focused).toHaveAttribute('aria-label', /^Bureau, dette de/)

  await page.keyboard.press('Enter')
  // Escape works once the card is held: the focus is then on a free slot.
  await expect(focused).toHaveAttribute('aria-label', /emplacement libre$/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.moving-debt-card')).toHaveCount(0)
  await expect(deskCards).toHaveCount(2)

  const pauseMenu = page.getByRole('dialog', { name: 'Pause' })
  await page.keyboard.press('Escape')
  await expect(pauseMenu).toBeVisible()
  // In a dialog, the arrows move the focus between its buttons.
  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveText('Paramètres')
  await page.keyboard.press('ArrowUp')
  await expect(focused).toHaveText('Reprendre la partie')
  await page.keyboard.press('Escape')
  await expect(pauseMenu).toBeHidden()
  expect(problems).toEqual([])
})

test('moves a cellar card to another cellar slot and ends the turn with Enter', async ({
  page,
}) => {
  const problems = watchProblems(page)
  await startPlay(page)
  const focused = page.locator(':focus')
  const cellarCards = page.locator('.cellar-slot .debt-slot__card')
  const hints = page.locator('.play-hint:not(.trait-hint)')
  const ready = () =>
    expect(page.locator('.hud')).toHaveAttribute('data-input-blocked', 'false', { timeout: 10_000 })

  for (let card = 0; card < 3; card += 1) {
    await ready()
    if (card === 0) await page.keyboard.press('ArrowDown')
    await expect(focused).toHaveAttribute('aria-label', /^Bureau, dette de/)
    await page.keyboard.press('Enter')
    await expect(focused).toHaveAttribute('aria-label', 'Plafond, emplacement libre')
    // Right along the ceiling, then into the cellar's closest free slot.
    for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowRight')
    await expect(focused).toHaveAttribute('aria-label', 'Cave, emplacement libre')
    await page.keyboard.press('Enter')
    await expect(cellarCards).toHaveCount(card + 1)
    // Back on the desk's next card, or nowhere once the desk is empty.
    if (card < 2) await expect(focused).toHaveAttribute('aria-label', /^Bureau, dette de/)
    else await expect(focused).toHaveCount(0)
  }

  // A held cellar card can go to another free cellar slot: a visual move only.
  await ready()
  const before = await page
    .locator('.cellar-slot')
    .evaluateAll((slots) => slots.map((slot) => slot.querySelector('.debt-slot__card') !== null))
  // With the desk empty, the first arrow lands on the cellar's first card.
  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('aria-label', /^Cave, dette de/)
  await page.keyboard.press('Enter')
  await expect(focused).toHaveAttribute('aria-label', 'Plafond, emplacement libre')
  for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowRight')
  await expect(focused).toHaveAttribute('aria-label', 'Cave, emplacement libre')
  await page.keyboard.press('Enter')
  await expect(page.locator('.moving-debt-card')).toHaveCount(0)
  await expect(cellarCards).toHaveCount(3)
  // The desk is empty: the focus is dropped.
  await expect(focused).toHaveCount(0)
  const after = await page
    .locator('.cellar-slot')
    .evaluateAll((slots) => slots.map((slot) => slot.querySelector('.debt-slot__card') !== null))
  expect(after).not.toEqual(before)

  // On a control outside the scene, Enter keeps its own action: the toggle flips, the turn stays.
  const turns = page.locator('[data-hud="turns"] .score-module__value')
  const helpToggle = page.getByRole('button', { name: "Afficher l'aide" })
  await helpToggle.focus()
  await page.keyboard.press('Enter')
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(turns).toHaveText('1')

  // Escape lets go of a focused card, without opening the pause menu: Enter then ends the turn.
  await focused.blur()
  await page.keyboard.press('ArrowDown')
  await expect(focused).toHaveAttribute('aria-label', /^Cave, dette de/)
  await page.keyboard.press('Escape')
  await expect(focused).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Pause' })).toHaveCount(0)
  await expect(hints).toHaveText([/Entrée\s*fin du tour/, /F\s*ouvrir le frigo/])
  await page.keyboard.press('Enter')
  await expect(turns).toHaveText('2')
  // A keyboard player starts the new turn on the desk's first card.
  await expect(focused).toHaveAttribute('aria-label', /^Bureau, dette de/, { timeout: 15_000 })
  expect(problems).toEqual([])
})

test('guides the first turn with two dialogs, then never again', async ({ page }) => {
  const problems = watchProblems(page)
  await startPlay(page, 'Express', { tutorial: true })
  const welcome = page.getByRole('dialog', { name: 'Bienvenue à l’Élysée !' })
  const help = page.getByRole('dialog', { name: 'Besoin d’aide ?' })

  await expect(welcome).toBeVisible()
  // Under a dialog the page is inert, and Escape acts as the dialog's button, not the pause menu.
  expect(await page.locator('.room').evaluate((room) => room.closest('[inert]') !== null)).toBe(
    true,
  )
  await page.keyboard.press('Escape')
  await expect(help).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Pause' })).toHaveCount(0)
  await expect(help.getByRole('button', { name: 'C’est parti' })).toBeFocused()
  // The help dialog shows the zones' "?" buttons it points to.
  await expect(page.getByRole('button', { name: "Afficher l'aide" })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await help.getByRole('button', { name: 'C’est parti' }).click()
  await expect(help).toBeHidden()
  await placeDeskCard(page)

  await page.getByRole('button', { name: 'Paramètres' }).click()
  await page
    .getByRole('dialog', { name: 'Pause' })
    .getByRole('button', { name: 'Paramètres' })
    .click()
  await expect(page.getByRole('checkbox', { name: 'Activer le tutoriel' })).not.toBeChecked()
  expect(problems).toEqual([])
})

test('explains a zone from its help button', async ({ page }) => {
  await startPlay(page)
  // The toolbar's toggle shows the zones' "?" buttons, hidden by default.
  const helpToggle = page.getByRole('button', { name: "Afficher l'aide" })
  const fireHelp = page.getByRole('button', { name: 'Aide : Feu' })
  await expect(helpToggle).toHaveAttribute('aria-pressed', 'false')
  await expect(fireHelp).toHaveCount(0)
  await helpToggle.click()
  await fireHelp.click()
  const help = page.getByRole('dialog', { name: 'Feu' })
  await expect(help).toContainText('1 tour par milliard')
  await page.keyboard.press('Escape')
  await expect(help).toBeHidden()

  await helpToggle.click()
  await expect(fireHelp).toHaveCount(0)
})

test.describe('on a phone held upright', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('asks to turn the phone', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Tournez votre téléphone')).toBeVisible()
  })
})

test('keeps the game, without the rotation screen, in a narrow desktop window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 900 })
  await page.goto('/')
  await expect(page.getByText('Tournez votre téléphone')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeVisible()
})

test.describe('in the production build', () => {
  test.use({ baseURL: 'http://localhost:5198' })

  /** The statistics each page sent; the preview server has no Worker to receive them. */
  let sentStats: { type: string }[]
  test.beforeEach(async ({ page }) => {
    sentStats = []
    await page.route('/api/stats', async (route) => {
      sentStats.push(route.request().postDataJSON())
      await route.fulfill({ status: 204 })
    })
  })

  test('sends anonymous statistics, until told not to', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Lancer la partie' }).click()
    await expect
      .poll(() => sentStats)
      .toEqual([
        { type: 'open', device: 'mouse', isInstalled: false },
        { type: 'start', mode: 'classic' },
      ])

    sentStats = []
    await page.evaluate(() =>
      localStorage.setItem('dette-inside.settings', JSON.stringify({ sendStatistics: false })),
    )
    await page.reload()
    await page.getByRole('button', { name: 'Reprendre la partie' }).click()
    await expect(page.locator('.hud')).toBeVisible()
    expect(sentStats).toEqual([])
  })

  // The build rewrites CSS values: the facade once vanished there only.
  test('zooms the palace facade into the play screen', async ({ page }) => {
    const problems = watchProblems(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Classique' }).click()
    await page.getByRole('button', { name: 'Lancer la partie' }).click()

    const wholeFacade = page.locator('canvas.shell-level').first()
    await expect(wholeFacade).toBeAttached()
    // Hold the zoom shortly after its start, where the whole facade shows.
    const transition =
      "document.getAnimations().filter((a) => a.effect.target?.closest('.scene-transition'))"
    await page.evaluate(`${transition}.forEach((a) => { a.pause(); a.currentTime = 100 })`)
    await expect(wholeFacade).toHaveCSS('opacity', '1')
    await page.evaluate(`${transition}.forEach((a) => a.play())`)

    await expect(page.locator('.scene-transition')).toHaveCount(0)
    await expect(page.locator('.hud')).toBeVisible()
    expect(problems).toEqual([])
  })

  test('starts and plays offline after one visit', async ({ page, context }) => {
    await page.goto('/')
    await page.evaluate('navigator.serviceWorker.ready.then(() => {})')
    await context.setOffline(true)

    const problems = watchProblems(page)
    await startPlay(page)
    await placeDeskCard(page)
    expect(problems).toEqual([])
  })
})
