import { tick } from 'svelte'
import { playGameSound, playScoreNote, resetScoreNotes } from './audio/game-sounds'
import { debugLog } from '../../platform/debug'
import { debtCardFloat } from './anim/debt-card-float'
import { debtCardMove } from './anim/debt-card-move'
import { debtCardReveal } from './anim/debt-card-reveal'
import { debtGoing } from './anim/debt-going'
import { fireGaugeIn, fireGaugeOut } from './anim/fire-gauge-slide'
import { gaugeBlockIn } from './anim/gauge-block-in'
import { gaugeStep } from './anim/gauge-step'
import { heartbeat } from './anim/heartbeat'
import { toggleFridgeDoor } from './anim/fridge-door'
import { deferred, type Motion } from './anim/motion'
import { scoreParticles } from './anim/score-particles'
import { after, all, stagger, wait } from './anim/sequence'
import { valueGain } from './anim/value-gain'
import { directorState, type GhostDebt, type MovingDebtCardState } from './director-state.svelte'
import type { BurningDebt, Debt, Game, GameEvent, ZoneId } from './engine'
import { presentationTiming as timing } from './presentation-timing'
import { runState } from './run-state.svelte'
import { fridgeDoorFrames } from './scene/FridgeDoor.svelte'
import {
  debtCardElement,
  fireGaugeElements,
  fireGaugeRoot,
  fridgeGaugeElement,
} from './scene/debt-card-elements'
import { hudScoreElement, hudScoreLandingPoint } from './ui/hud-elements'
import type { MovingDebtCardView } from './scene/moving-debt-card'
import {
  movingDebtCardFocusPose,
  slotCapacities,
  slotPose,
  type SlotPose,
  type SlotReference,
} from './scene/slot-layout'

/**
 * Non-reactive handles of one moving card. Its phase lives only in
 * `directorState`; this map keeps what cannot be reactive.
 */
type DebtCardHandles = {
  view: MovingDebtCardView
  motion?: Motion
}

type GameEventPresentation = {
  /** UI-only target slots deliberately omitted from compact engine commands. */
  debtDestinations?: ReadonlyMap<string, SlotReference>
  /** A turn update is presented as one ordered sequence with input blocked. */
  isTurnUpdate?: boolean
  /** The game before a turn update, read once to show values until each slot's turn. */
  previousGame?: Game
}

type DepartureEvent = Extract<
  GameEvent,
  { type: 'fridge-frozen' | 'fire-burned' | 'ceiling-series-cleared' }
>

const departureZones: Record<DepartureEvent['type'], ZoneId> = {
  'fridge-frozen': 'fridge',
  'fire-burned': 'fire',
  'ceiling-series-cleared': 'ceiling',
}

let fridgeDoorMotion: Motion | null = null
/** Counts door presentations, so a reset drops a closing still waiting for its cards. */
let fridgeDoorRequest = 0
const debtCardHandles = new Map<string, DebtCardHandles>()
/** Every motion of a running sequence, so a reset can cancel them at once. */
const sequenceMotions = new Set<Motion>()
/** Settles when the scene mounts the visual twin of a dealt debt. */
const twinMounts = new Map<string, (outcome: 'completed' | 'cancelled') => void>()
/** Provided by the scene: the visual slot of a debt, which only the scene knows. */
let locateDebtSlot: ((debtId: string) => SlotReference | null) | null = null

export function registerSlotLocator(locator: typeof locateDebtSlot) {
  locateDebtSlot = locator
}

/** Starts the sole focus-card journey when no other card currently occupies it. */
export function beginDebtSelection(debtId: string, source: SlotReference) {
  if (directorState.movingDebtCards.some((card) => card.kind !== 'placing')) {
    debugLog('director', 'debt selection ignored: focus occupied', { debtId })
    return false
  }

  directorState.movingDebtCards = [
    ...directorState.movingDebtCards,
    { kind: 'picking', debtId, source },
  ]
  debugLog('director', 'debt selection started', { debtId, source })
  playGameSound('pick-up')
  return true
}

type SelectedDebtCard = Extract<MovingDebtCardState, { kind: 'picking' | 'held' }>

/** The card travelling to or waiting at the focus position. */
function selectedCard(): SelectedDebtCard | undefined {
  return directorState.movingDebtCards.find(
    (card): card is SelectedDebtCard => card.kind === 'picking' || card.kind === 'held',
  )
}

export function selectedDebtId() {
  return selectedCard()?.debtId ?? null
}

/** The slot the selected debt was picked from. */
export function selectedDebtSource(): SlotReference | null {
  return selectedCard()?.source ?? null
}

/** Returns the debt currently held in the shared focus position. */
export function heldDebtId() {
  return directorState.movingDebtCards.find((card) => card.kind === 'held')?.debtId ?? null
}

/** Receives a mounted visual twin and starts the selection travel from its source. */
export function registerMovingDebtCard(debtId: string, view: MovingDebtCardView, source: SlotPose) {
  if (debtCardHandles.has(debtId)) return
  if (movingDebtState(debtId)?.kind === 'dealing') {
    debtCardHandles.set(debtId, { view })
    twinMounts.get(debtId)?.('completed')
    return
  }
  if (movingDebtState(debtId)?.kind !== 'picking') return

  const handles: DebtCardHandles = { view }
  const motion = debtCardMove.direct(view, source, movingDebtCardFocusPose)
  handles.motion = motion
  debtCardHandles.set(debtId, handles)
  debugLog('director', 'starting debt selection motion', { debtId })

  void motion.finished.then((outcome) => {
    const state = movingDebtState(debtId)
    if (outcome === 'cancelled' || handles.motion !== motion || state?.kind !== 'picking') return

    replaceMovingDebtState(debtId, { kind: 'held', debtId, source: state.source })
    handles.motion = debtCardFloat(view)
    debugLog('director', 'debt held', { debtId })
  })
}

/**
 * Presents one accepted command result in the engine's original event order.
 * Departing debts become ghosts at once, before the committed `Game` renders.
 */
export function presentGameEvents(events: GameEvent[], presentation: GameEventPresentation = {}) {
  debugLog('director', 'presenting events', { events })

  const departures = events.filter(isDepartureEvent)
  const scoreGain = events.reduce(
    (total, event) => (event.type === 'score-increased' ? total + event.amount : total),
    0,
  )
  const blocksInput = presentation.isTurnUpdate === true || departures.length > 0
  // The score's notes climb across every zone of one command, then start over.
  if (departures.length > 0) resetScoreNotes()

  directorState.ghostDebts = [
    ...directorState.ghostDebts,
    ...departures.flatMap((event) =>
      event.debts.map((debt): GhostDebt => ({ debt, zone: departureZones[event.type] })),
    ),
  ]
  directorState.tuckedGaugeDebtIds = [
    ...directorState.tuckedGaugeDebtIds,
    ...events.flatMap((event) =>
      event.type === 'debt-moved' && event.destination === 'fire' ? [event.debtId] : [],
    ),
  ]
  directorState.pendingDebtIds = [
    ...directorState.pendingDebtIds,
    ...events.flatMap((event) =>
      event.type === 'debts-dealt' ? event.debts.map(({ id }) => id) : [],
    ),
  ]
  if (scoreGain > 0 && runState.game) {
    directorState.displayedScore ??= runState.game.score - scoreGain
  }
  const before = presentation.previousGame
  if (before) {
    directorState.shownBurnProgress = Object.fromEntries(
      before.zones.fire.debts.map(({ debt, burnProgress }) => [debt.id, burnProgress]),
    )
    directorState.shownDebtValues = Object.fromEntries(
      before.zones.cellar.debts.map(({ id, value }) => [id, value]),
    )
    directorState.shownFreezeProgress = before.zones.fridge.freezeProgress
  }
  if (blocksInput) directorState.blockingPresentations += 1

  void presentSequence(events, presentation).finally(() => endPresentation(blocksInput))
}

/**
 * Deals the opening hand, already in `Game`, as a normal deal once the scene
 * entrance has finished. Input waits until the last card lands.
 */
export function presentOpeningDeal(debts: Debt[], sceneEntrance: Promise<unknown>) {
  directorState.pendingDebtIds = [...directorState.pendingDebtIds, ...debts.map(({ id }) => id)]
  directorState.blockingPresentations += 1

  const sequence = async () => {
    if (!(await play(settledWith(sceneEntrance)))) return
    if (!(await play(wait(timing.afterSceneEntrance)))) return
    await presentDeal(debts)
  }
  void sequence().finally(() => endPresentation(true))
}

function endPresentation(blockedInput: boolean) {
  if (blockedInput) {
    directorState.blockingPresentations = Math.max(0, directorState.blockingPresentations - 1)
  }
  settleDisplayedScore()
  if (directorState.blockingPresentations === 0) {
    directorState.resolvingZone = null
    clearShownValues()
  }
}

/** Wraps a promise as a cancellable Motion of a sequence. */
function settledWith(promise: Promise<unknown>): Motion {
  const motion = deferred()
  void promise.then(() => motion.settle('completed'))
  return motion
}

async function presentSequence(events: GameEvent[], presentation: GameEventPresentation) {
  if (presentation.isTurnUpdate) await play(placingCardsLanded())

  let placing: Motion | undefined
  for (const event of events) {
    switch (event.type) {
      case 'fridge-door-set':
        presentFridgeDoor(event.isOpen)
        break
      case 'debt-moved':
        placing = presentDebtMove(event, presentation.debtDestinations?.get(event.debtId))
        if (event.destination === 'fire') void presentFireGaugeIn(event.debtId, placing)
        break
      case 'ceiling-series-cleared':
        if (placing && !(await play(placing))) return
        // The pause after the last card lands is the time the light comes up.
        if (
          !(await resolveZone(
            'ceiling',
            () => {
              playGameSound('ceiling-cleared')
              return presentDepartures(event.debts, timing.moveDepartureGap)
            },
            timing.afterCeilingSeries,
          ))
        )
          return
        break
      case 'fridge-freeze-progressed':
        if (!(await resolveZone('fridge', () => presentFridgeStep(event.progress)))) return
        break
      case 'fridge-frozen':
        if (!(await resolveZone('fridge', () => presentFridgeFreeze(event.debts)))) return
        break
      case 'fire-burn-progressed':
        if (!(await resolveZone('fire', () => presentFireTurn(event.debts, burnedDebtIds(events)))))
          return
        break
      case 'fire-burned':
        // Presented slot by slot with the fire's burn progress.
        break
      case 'score-increased':
        // Departures already raised the displayed score as their particles landed.
        break
      case 'cellar-debts-increased':
        if (!changedCellarDebts(event.debts).length) break
        if (
          !(await resolveZone('cellar', () =>
            presentCellarIncrease(changedCellarDebts(event.debts)),
          ))
        )
          return
        break
      case 'debts-dealt':
        if (!(await resolveZone('desk', () => presentDeal(event.debts)))) return
        break
    }
  }
}

/** Once the card has landed in the fire, its burn gauge slides out from behind it. */
async function presentFireGaugeIn(debtId: string, placing: Motion | undefined) {
  if (placing && !(await play(placing))) return
  await tick()
  await play(fireGaugeIn(fireGaugeElements(debtId)))
  directorState.tuckedGaugeDebtIds = directorState.tuckedGaugeDebtIds.filter((id) => id !== debtId)
}

/** Plays the generic departure of each ghost, staggered, then forgets them. */
async function presentDepartures(debts: Debt[], gap: number): Promise<boolean> {
  await tick()
  const completed = await play(stagger(inSlotOrder(debts), gap, departureOf))
  forgetGhosts(debts)
  return completed
}

/** A card departs (its fire gauge shrinking first) and sends its value to the score. */
function departureOf(debt: Debt): Motion {
  const card = debtCardElement(debt.id)
  const going = () => (card ? debtGoing(card) : wait(0))
  const gauge = fireGaugeRoot(debt.id)
  const departure = gauge ? all([fireGaugeOut(gauge), after(timing.gaugeLead, going)]) : going()
  launchScore(card, debt.value)
  return departure
}

function forgetGhosts(debts: Debt[]) {
  const departed = new Set(debts.map(({ id }) => id))
  directorState.ghostDebts = directorState.ghostDebts.filter(
    (ghost) => !departed.has(ghost.debt.id),
  )
}

/**
 * The fire resolves slot by slot: a debt still burning shows its +1, a debt
 * that has burnt out departs and scores.
 */
async function presentFireTurn(progressed: BurningDebt[], burnedIds: Set<string>) {
  await tick()
  const debts = progressed.map(({ debt }) => debt)
  const completed = await play(
    stagger(inSlotOrder(debts), timing.turnSlotGap, (debt) => {
      showCommittedBurnProgress(debt.id)
      playGameSound(burnedIds.has(debt.id) ? 'debt-burned' : 'burn-step')
      if (burnedIds.has(debt.id)) return departureOf(debt)
      const bar = fireGaugeElements(debt.id)[0]
      const progress = progressed.find((burning) => burning.debt.id === debt.id)?.burnProgress ?? 0
      return bar ? gaugeProgress(bar, bar.children[progress - 1]) : wait(0)
    }),
  )
  forgetGhosts(debts.filter(({ id }) => burnedIds.has(id)))
  return completed
}

/** The fridge's freezing gauge shows its +1. */
async function presentFridgeStep(progress: number): Promise<boolean> {
  directorState.shownFreezeProgress = progress
  playGameSound('freeze-step')
  await tick()
  const gauge = fridgeGaugeElement()
  const block = gauge?.querySelectorAll('.fridge-gauge__block')[progress - 1]
  return play(gauge ? gaugeProgress(gauge, block) : wait(0))
}

/** A gauge beats while its block just filled lands in place. */
function gaugeProgress(gauge: HTMLElement, block: Element | undefined): Motion {
  return block instanceof HTMLElement
    ? all([gaugeStep(gauge), gaugeBlockIn(block)])
    : gaugeStep(gauge)
}

/** The gauge fills up, then the frozen debts depart slot by slot. */
async function presentFridgeFreeze(debts: Debt[]): Promise<boolean> {
  const total = runState.ruleset?.zones.fridge.freezeTurns ?? 0
  if (!(await presentFridgeStep(total))) return false
  playGameSound('fridge-frozen')
  const completed = await presentDepartures(debts, timing.turnSlotGap)
  directorState.shownFreezeProgress = null
  return completed
}

function showCommittedBurnProgress(debtId: string) {
  const { [debtId]: _shown, ...others } = directorState.shownBurnProgress
  directorState.shownBurnProgress = others
}

function changedCellarDebts(debts: Debt[]): Debt[] {
  return debts.filter(({ id, value }) => directorState.shownDebtValues[id] !== value)
}

function burnedDebtIds(events: GameEvent[]): Set<string> {
  return new Set(
    events.flatMap((event) =>
      event.type === 'fire-burned' ? event.debts.map(({ id }) => id) : [],
    ),
  )
}

function clearShownValues() {
  directorState.shownBurnProgress = {}
  directorState.shownDebtValues = {}
  directorState.shownFreezeProgress = null
}

/**
 * Deals one card after another: each appears edge-on at the focus position,
 * turns face-on, then flies to its slot, where the committed card appears.
 */
async function presentDeal(debts: Debt[]): Promise<boolean> {
  const ruleset = runState.ruleset
  for (const debt of debts) {
    await tick()
    const destination = locateDebtSlot?.(debt.id)
    if (!ruleset || !destination) {
      revealPendingDebt(debt.id)
      continue
    }

    directorState.movingDebtCards = [
      ...directorState.movingDebtCards,
      { kind: 'dealing', debtId: debt.id, destination },
    ]
    if (!(await play(twinMounted(debt.id)))) return false
    const handles = debtCardHandles.get(debt.id)
    if (!handles) return false
    playGameSound('deal-appear')
    if (!(await play(debtCardReveal(handles.view)))) return false

    const target = slotPose(destination, slotCapacities(ruleset))
    playGameSound('deal-place', debtCardMove.landingTime('desk'))
    const flight = landInSlot(
      debt.id,
      handles,
      debtCardMove.direct(handles.view, movingDebtCardFocusPose, target),
    )
    const landed = await play(flight)
    revealPendingDebt(debt.id)
    if (!landed) return false
  }
  return true
}

function twinMounted(debtId: string): Motion {
  const mounted = deferred()
  twinMounts.set(debtId, mounted.settle)
  void mounted.finished.then(() => twinMounts.delete(debtId))
  return mounted
}

function revealPendingDebt(debtId: string) {
  directorState.pendingDebtIds = directorState.pendingDebtIds.filter((id) => id !== debtId)
}

/** Score particles still flying, outside any sequence. */
const scoreFlights = new Set<Motion>()

/**
 * Particles fly from a departing card to the HUD score on their own: they
 * hold neither the sequence, the zone light nor input. The score rises by the
 * debt's value and beats as they land, and shows `Game` again once the last
 * flight has landed and no presentation runs.
 */
function launchScore(card: HTMLElement | null, value: number) {
  /** The HUD figure changes here, with its sound and beat. */
  const raiseScore = () => {
    if (directorState.displayedScore !== null) directorState.displayedScore += value
    playScoreNote()
    const score = hudScoreElement()
    if (score) heartbeat(score)
  }
  const landing = hudScoreLandingPoint()
  if (!card || !landing) return raiseScore()

  const flight = scoreParticles(card.getBoundingClientRect(), landing)
  scoreFlights.add(flight)
  void flight.finished.then((outcome) => {
    scoreFlights.delete(flight)
    if (outcome === 'completed') raiseScore()
    settleDisplayedScore()
  })
}

function settleDisplayedScore() {
  if (directorState.blockingPresentations === 0 && scoreFlights.size === 0) {
    directorState.displayedScore = null
  }
}

/** Cellar cards that gained value beat one after another. */
async function presentCellarIncrease(debts: Debt[]): Promise<boolean> {
  await tick()
  return play(
    stagger(inSlotOrder(debts), timing.turnSlotGap, (debt) => {
      const { [debt.id]: shown, ...others } = directorState.shownDebtValues
      directorState.shownDebtValues = others
      const card = debtCardElement(debt.id)
      if (!card) return wait(0)
      playGameSound('cellar-interest')
      const gain = `+${debt.value - (shown ?? debt.value - 1)}`
      return all([heartbeat(card, timing.cellarBeat), valueGain(card, gain)])
    }),
  )
}

/** Effects follow the slots' visual order, not the order debts entered a zone. */
function inSlotOrder(debts: Debt[]): Debt[] {
  const slotIndex = (debt: Debt) => locateDebtSlot?.(debt.id)?.index ?? Number.MAX_SAFE_INTEGER
  return [...debts].sort((left, right) => slotIndex(left) - slotIndex(right))
}

/**
 * Lights a zone, then resolves it. Changing zone is the breath of a turn
 * update: the old light fades out while the new one fades in, and the zone
 * starts once its light is up. The light stays on until the next zone or the
 * end of the presentation. The scene lights only zones where something
 * happens on its own: for the desk, the previous light just goes out.
 */
async function resolveZone(
  zone: ZoneId,
  resolve: () => Promise<boolean>,
  lightChange: number = timing.betweenTurnZones,
): Promise<boolean> {
  if (directorState.resolvingZone !== zone) {
    directorState.zoneLightFade = lightChange
    directorState.resolvingZone = zone
    if (!(await play(wait(lightChange)))) return false
  }
  return resolve()
}

/** Runs a motion as part of a sequence; resolves false if it was cancelled. */
async function play(motion: Motion): Promise<boolean> {
  sequenceMotions.add(motion)
  const outcome = await motion.finished
  sequenceMotions.delete(motion)
  return outcome === 'completed'
}

/**
 * Once every card still flying to a slot, or to one of `zone`'s, has landed:
 * a turn update starts after all of them, a closing fridge door after its own.
 */
function placingCardsLanded(zone?: ZoneId): Motion {
  const flights = directorState.movingDebtCards
    .filter((card) => card.kind === 'placing')
    .filter((card) => zone === undefined || card.destination.zone === zone)
    .map((card) => debtCardHandles.get(card.debtId)?.motion)
    .filter((motion) => motion !== undefined)

  return {
    finished: Promise.all(flights.map((flight) => flight.finished)).then(() => 'completed'),
    cancel: () => undefined,
  }
}

function isDepartureEvent(event: GameEvent): event is DepartureEvent {
  return event.type in departureZones
}

/**
 * Keeps the prior door frame visible while the already-committed state
 * changes. A closing door first waits for the cards still flying into the
 * fridge, so none passes through it; meanwhile it counts as moving, which
 * hides its button.
 */
function presentFridgeDoor(isOpen: boolean) {
  fridgeDoorMotion?.cancel()
  const request = ++fridgeDoorRequest

  const fromFrame = isOpen ? fridgeDoorFrames.closed : fridgeDoorFrames.open
  const toFrame = isOpen ? fridgeDoorFrames.open : fridgeDoorFrames.closed
  directorState.fridgeDoorFrame = fromFrame
  directorState.isFridgeDoorAnimating = true

  const start = () => {
    if (request !== fridgeDoorRequest) return
    debugLog('director', 'starting fridge door motion', { isOpen })
    playGameSound(isOpen ? 'fridge-open' : 'fridge-close')
    const motion = toggleFridgeDoor({
      fromFrame,
      toFrame,
      onFrame: (frame) => {
        directorState.fridgeDoorFrame = frame
      },
    })
    fridgeDoorMotion = motion

    void motion.finished.then(() => {
      if (fridgeDoorMotion !== motion) return

      fridgeDoorMotion = null
      directorState.fridgeDoorFrame = null
      directorState.isFridgeDoorAnimating = false
      debugLog('director', 'fridge door motion completed', { isOpen })
    })
  }

  if (isOpen) start()
  else void placingCardsLanded('fridge').finished.then(start)
}

/** Sends a held visual twin to its destination slot after the engine commits. */
function presentDebtMove(
  event: Extract<GameEvent, { type: 'debt-moved' }>,
  visualDestination?: SlotReference,
): Motion | undefined {
  const handles = debtCardHandles.get(event.debtId)
  const ruleset = runState.ruleset
  if (!handles || !ruleset || movingDebtState(event.debtId)?.kind !== 'held') {
    debugLog('director', 'debt motion skipped: no held twin', { debtId: event.debtId })
    return undefined
  }

  const destination =
    visualDestination?.zone === event.destination
      ? visualDestination
      : { zone: event.destination, index: event.destinationIndex }
  replaceMovingDebtState(event.debtId, { kind: 'placing', debtId: event.debtId, destination })

  const target = slotPose(destination, slotCapacities(ruleset))
  handles.motion?.cancel()
  const motion =
    destination.zone === 'desk'
      ? debtCardMove.direct(handles.view, movingDebtCardFocusPose, target)
      : debtCardMove.elastic(handles.view, movingDebtCardFocusPose, target, destination.zone)
  debugLog('director', 'starting debt target motion', { debtId: event.debtId, destination })
  playGameSound('place-card', debtCardMove.landingTime(destination.zone))
  return landInSlot(event.debtId, handles, motion)
}

/**
 * Puts the held debt back in its source slot, or in `destination` of the same
 * zone; the committed card reappears once it lands.
 */
export function returnHeldDebt(destination?: SlotReference) {
  const card = directorState.movingDebtCards.find((moving) => moving.kind === 'held')
  const ruleset = runState.ruleset
  const handles = card ? debtCardHandles.get(card.debtId) : undefined
  if (card?.kind !== 'held' || !ruleset || !handles) return

  replaceMovingDebtState(card.debtId, {
    kind: 'placing',
    debtId: card.debtId,
    destination: destination ?? card.source,
  })
  handles.motion?.cancel()
  const source = slotPose(destination ?? card.source, slotCapacities(ruleset))
  debugLog('director', 'returning held debt', { debtId: card.debtId })
  // The same direct flight as to the desk, whatever the slot.
  playGameSound('return-card', debtCardMove.landingTime('desk'))
  landInSlot(
    card.debtId,
    handles,
    debtCardMove.direct(handles.view, movingDebtCardFocusPose, source),
  )
}

/** Tracks a flight to a slot and removes the visual twin once it lands. */
function landInSlot(debtId: string, handles: DebtCardHandles, motion: Motion): Motion {
  handles.motion = motion
  void motion.finished.then((outcome) => {
    if (outcome === 'cancelled' || handles.motion !== motion) return

    debtCardHandles.delete(debtId)
    removeMovingDebtState(debtId)
    debugLog('director', 'debt landed in slot', { debtId })
  })
  return motion
}

function movingDebtState(debtId: string) {
  return directorState.movingDebtCards.find((card) => card.debtId === debtId)
}

function replaceMovingDebtState(debtId: string, next: MovingDebtCardState) {
  directorState.movingDebtCards = directorState.movingDebtCards.map((card) =>
    card.debtId === debtId ? next : card,
  )
}

function removeMovingDebtState(debtId: string) {
  directorState.movingDebtCards = directorState.movingDebtCards.filter(
    (card) => card.debtId !== debtId,
  )
}

/** Cancels transient presentation while the play screen is being removed. */
export function resetDirector() {
  fridgeDoorRequest += 1
  fridgeDoorMotion?.cancel()
  fridgeDoorMotion = null
  directorState.fridgeDoorFrame = null
  directorState.isFridgeDoorAnimating = false

  for (const handles of debtCardHandles.values()) handles.motion?.cancel()
  debtCardHandles.clear()
  directorState.movingDebtCards = []

  for (const motion of sequenceMotions) motion.cancel()
  sequenceMotions.clear()
  for (const flight of scoreFlights) flight.cancel()
  scoreFlights.clear()
  directorState.ghostDebts = []
  directorState.pendingDebtIds = []
  directorState.tuckedGaugeDebtIds = []
  directorState.displayedScore = null
  clearShownValues()
  directorState.resolvingZone = null
  directorState.blockingPresentations = 0
  debugLog('director', 'reset')
}
