<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import {
    heldDebtId,
    presentOpeningDeal,
    registerMovingDebtCard,
    registerSlotLocator,
    resetDirector,
    selectedDebtId,
  } from '../director'
  import { directorState, type MovingDebtCardState } from '../director-state.svelte'
  import {
    canEndTurn,
    ceilingRequiredValue,
    debtTraitForbiddenZone,
    zoneDebts,
    type DebtTrait,
    type Game,
    type Ruleset,
    type ZoneId,
  } from '../engine'
  import {
    isInputBlocked,
    legalSelectedDebtDestinations,
    requestDebtMove,
    requestDebtSelection,
    requestFridgeDoorToggle,
    openZoneHelp,
    requestSelectionCancel,
    requestTurnEnd,
  } from '../play-actions'
  import CeilingZone from './CeilingZone.svelte'
  import CellarZone from './CellarZone.svelte'
  import DeskZone from './DeskZone.svelte'
  import FireZone from './FireZone.svelte'
  import Fireplace from './Fireplace.svelte'
  import FridgeGauge from './FridgeGauge.svelte'
  import FridgeControl from './FridgeControl.svelte'
  import FridgeDoor from './FridgeDoor.svelte'
  import FridgeZone from './FridgeZone.svelte'
  import MovingDebtCard from './MovingDebtCard.svelte'
  import ZoneHeader from './ZoneHeader.svelte'
  import ZoneSpotlight from './ZoneSpotlight.svelte'
  import {
    directionKeys,
    focusableSlots,
    focusedTarget,
    fridgeDoorKey,
    isPressKey,
    slotInDirection,
  } from './scene-keyboard'
  import { playState } from '../play-state.svelte'
  import { settingsState } from '../../settings/settings-state.svelte'
  import {
    assignDebtToSceneSlot,
    assignedSlotDebts,
    findDebtSlot,
    reconcileSceneSlotAssignments,
    type SceneSlotAssignments,
  } from './slot-assignments'
  import {
    fridgeControlLayout,
    fridgeGaugeLayout,
    mapZones,
    movingDebtCardFocusPose,
    sceneCamera,
    sceneZoneLayouts,
    slotCapacities,
    flatZoneHeaderLayouts,
    slotPose,
    type SlotReference,
  } from './slot-layout'

  /**
   * Root of the game world. It renders the committed `Game` it receives, reads
   * director state, and sends player intents to play actions. Zone components
   * below it receive props only.
   */
  let { game, ruleset }: { game: Game; ruleset: Ruleset } = $props()

  let isFridgeDoorReady = $state(false)

  /**
   * Visual slot memory for this rendered run (decision 008). Plain variables:
   * they only memoize the derived layout below and are dropped with the scene.
   */
  let rememberedSlots: SceneSlotAssignments = mapZones(() => [])
  const selectedSlots = new Map<string, SlotReference>()
  /** Bumped when a slot is chosen without an engine change (a cellar card moved within the cellar). */
  let slotChoices = $state(0)

  /** Keeps every debt in its slot, applying the slots the player just clicked. */
  const slotLayout = $derived.by(() => {
    void slotChoices
    let layout = rememberedSlots
    for (const [debtId, target] of selectedSlots) {
      layout = assignDebtToSceneSlot(layout, debtId, target)
    }
    selectedSlots.clear()

    layout = reconcileSceneSlotAssignments(
      layout,
      mapZones((zone) => shownDebts(zone).map(({ id }) => id)),
      slotCapacities(ruleset),
    )
    rememberedSlots = layout
    return layout
  })

  registerSlotLocator((debtId) => findDebtSlot(slotLayout, debtId))
  let room: HTMLDivElement

  /** The opening hand is dealt once every slot has entered. */
  onMount(() => {
    const entrance = room
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation instanceof CSSAnimation && animation.animationName === 'scene-slot-enter',
      )
      .map((animation) => animation.finished.catch(() => undefined))
    presentOpeningDeal(zoneDebts(game, 'desk'), Promise.all(entrance))
  })

  onDestroy(() => {
    resetDirector()
    registerSlotLocator(null)
  })

  /**
   * Slots enter one after another with the same gap, zone after zone in this
   * order: the first slot of a zone follows the last slot of the previous one.
   */
  const slotEntrance = {
    order: ['fridge', 'ceiling', 'fire', 'cellar', 'desk'] as const,
    duration: 320,
    gap: 70,
    /** Head start before the end of the shell-to-play transition, already nearly settled. */
    lead: 1000,
  }

  function zoneEntranceDelay(zone: ZoneId) {
    const capacities = slotCapacities(ruleset)
    let previousSlots = 0
    for (const previous of slotEntrance.order) {
      if (previous === zone) break
      previousSlots += capacities[previous]
    }
    return `${previousSlots * slotEntrance.gap}ms`
  }

  /**
   * A click anywhere else than a legal free slot or the fridge control cancels
   * the selection of a held debt (Escape does too, handled by the app). Listening
   * on `window` runs after Svelte's delegated handlers, so a slot click acts first.
   */
  const cancelSelectionOnOutsideClick: Attachment<HTMLDivElement> = (room) => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !room.contains(event.target)) return
      if (event.target.closest('.fridge-control, .zone-header')) return
      requestSelectionCancel()
    }
    window.addEventListener('click', onClick)
    return () => window.removeEventListener('click', onClick)
  }

  /**
   * Arrows (or Z Q S D) move the focus from slot to slot (`scene-navigation`);
   * with nothing focused, they land on the entry slot. Space and Enter press
   * the focused slot like a click or, with nothing focused, end the turn once
   * that is allowed. F toggles the fridge door. Other focused controls (a "?"
   * button, toolbar, HUD) keep their own Space and Enter. Ignored under a modal
   * dialog and with other modifiers.
   */
  const navigateWithKeys: Attachment<HTMLDivElement> = (room) => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (document.querySelector('[aria-modal="true"]')) return

      if (event.key.toUpperCase() === fridgeDoorKey) {
        if (!event.repeat && isFridgeDoorReady) requestFridgeDoorToggle()
        return
      }

      const direction = directionKeys[event.code]
      if (direction === undefined && !isPressKey(event)) return
      const focused = document.activeElement
      const hasFocus = focused instanceof HTMLElement && focused !== document.body
      if (hasFocus && !room.contains(focused)) return

      if (direction !== undefined) {
        event.preventDefault()
        if (isInputBlocked() || isSelectionStarting()) return
        if (hasFocus && focused.matches('.debt-slot')) {
          slotInDirection(room, focused, direction)?.focus()
        } else focusEntry()
        return
      }

      // The browser turns the key into a click on the focused control.
      if (focusedTarget() !== null) return
      event.preventDefault()
      // Not a key still down from a dialog that has just closed.
      if (event.repeat || isInputBlocked() || isSelectionStarting()) return
      if (heldDebtId() === null && canEndTurn(game, ruleset)) requestTurnEnd()
      else focusEntry()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }

  /** A card is travelling to the focus position: keys wait until it is held. */
  function isSelectionStarting() {
    return selectedDebtId() !== null && heldDebtId() === null
  }

  /**
   * Where the focus enters the scene: with a held card, its first legal slot
   * (fridge, ceiling, fire, then cellar); otherwise the desk's first card, or
   * the cellar's when the desk is empty.
   */
  function focusEntry() {
    const zones =
      heldDebtId() === null
        ? (['desk', 'cellar'] as const)
        : (['fridge', 'ceiling', 'fire', 'cellar'] as const)
    focusableSlots(room, zones)[0]?.focus()
  }

  /**
   * The focus follows a keyboard player: to the first legal slot once a card
   * is held, then to the desk's next card once it is placed, or nowhere when
   * the desk is empty.
   */
  let keyboardFocusAfter = $state<'pick' | 'move' | null>(null)

  $effect(() => {
    if (keyboardFocusAfter !== 'pick' || heldDebtId() === null) return
    keyboardFocusAfter = null
    void tick().then(focusEntry)
  })

  $effect(() => {
    if (keyboardFocusAfter !== 'move' || isInputBlocked() || !isFocusFree()) return
    keyboardFocusAfter = null
    void tick().then(() => {
      const next = focusableSlots(room, ['desk']).at(0)
      if (next) next.focus()
      else blurFocus()
    })
  })

  /**
   * A keyboard player starts each turn, the opening one included, on the
   * desk's first card once the deal has landed; a mouse player gets no focus.
   */
  let turnStartFocused = 0

  $effect(() => {
    if (isInputBlocked() || !isFocusFree() || game.turn === turnStartFocused) return
    turnStartFocused = game.turn
    if (!playState.isUsingKeyboard || game.status !== 'active') return
    void tick().then(() => {
      if (document.activeElement === document.body || document.activeElement === null) {
        focusableSlots(room, ['desk']).at(0)?.focus()
      }
    })
  })

  function blurFocus() {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  function isFromKeyboard() {
    return document.activeElement?.matches(':focus-visible') ?? false
  }

  /** Picks a card up. The focus leaves its slot, which turns inactive while the card is held. */
  function selectDebt(source: SlotReference, debtId: string) {
    keyboardFocusAfter = isFromKeyboard() ? 'pick' : null
    requestDebtSelection(source, debtId)
    blurFocus()
  }

  function markFridgeDoorReady() {
    isFridgeDoorReady = true
  }

  /** Records the exact clicked slot once the engine accepts the move. */
  function moveHeldDebtTo(destination: SlotReference) {
    const debtId = heldDebtId()
    const fromKeyboard = isFromKeyboard()
    if (debtId && requestDebtMove(destination)) {
      selectedSlots.set(debtId, destination)
      slotChoices += 1
      keyboardFocusAfter = fromKeyboard ? 'move' : null
    }
  }

  /** Shares zone coordinates with the direct card-flight layer. */
  function roomStyle() {
    const { desk, fridge, ceiling, fire, cellar } = sceneZoneLayouts

    return [
      `--camera-perspective: ${sceneCamera.perspective}px`,
      `--slot-entrance-duration: ${slotEntrance.duration}ms`,
      `--slot-entrance-gap: ${slotEntrance.gap}ms`,
      `--slot-entrance-lead: ${slotEntrance.lead}ms`,
      `--camera-origin: ${sceneCamera.originX}px ${sceneCamera.originY}px`,
      `--desk-x: ${desk.x}px`,
      `--desk-y: ${desk.y}px`,
      `--desk-width: ${desk.width}px`,
      `--desk-height: ${desk.height}px`,
      `--desk-rotation: ${desk.rotateX}deg`,
      `--desk-origin: ${desk.originX}px ${desk.originY}px`,
      `--fridge-x: ${fridge.x}px`,
      `--fridge-y: ${fridge.y}px`,
      `--fridge-width: ${fridge.width}px`,
      `--fridge-height: ${fridge.height}px`,
      `--fridge-rotation: ${fridge.rotateY}deg`,
      `--fridge-scale: ${fridge.scale}`,
      `--fridge-origin: ${fridge.originX}px ${fridge.originY}px`,
      `--ceiling-x: ${ceiling.x}px`,
      `--ceiling-y: ${ceiling.y}px`,
      `--ceiling-width: ${ceiling.width}px`,
      `--ceiling-height: ${ceiling.height}px`,
      `--fire-x: ${fire.x}px`,
      `--fire-y: ${fire.y}px`,
      `--fire-width: ${fire.width}px`,
      `--fire-height: ${fire.height}px`,
      `--cellar-x: ${cellar.x}px`,
      `--cellar-y: ${cellar.y}px`,
      `--cellar-width: ${cellar.width}px`,
      `--cellar-height: ${cellar.height}px`,
      `--cellar-rotation: ${cellar.rotateY}deg`,
      `--cellar-scale: ${cellar.scale}`,
      `--cellar-origin: ${cellar.originX}px ${cellar.originY}px`,
    ].join('; ')
  }

  /** Debts drawn by a visual twin or waiting for their dealing effect. */
  function activeDebtIds() {
    return [
      ...directorState.movingDebtCards.map((motion) => motion.debtId),
      ...directorState.pendingDebtIds,
    ]
  }

  function isFocusFree() {
    return !directorState.movingDebtCards.some((motion) => motion.kind !== 'placing')
  }

  function isLegalZone(zone: ZoneId) {
    return legalSelectedDebtDestinations().includes(zone)
  }

  /** Free legal slots become clickable once the selected card is held. */
  function targetSelect(zone: ZoneId) {
    return !isInputBlocked() && heldDebtId() !== null && isLegalZone(zone)
      ? (index: number) => moveHeldDebtTo({ zone, index })
      : undefined
  }

  function showsTargets() {
    return selectedDebtId() !== null
  }

  /** The selected card's trait, for the zone it forbids; its free slots show the shield. */
  function blockingTrait(zone: ZoneId): DebtTrait | undefined {
    const debtId = selectedDebtId()
    const trait = [...game.zones.desk.debts, ...game.zones.cellar.debts].find(
      (debt) => debt.id === debtId,
    )?.trait
    return trait !== undefined && debtTraitForbiddenZone[trait] === zone ? trait : undefined
  }

  function motionPose(motion: MovingDebtCardState) {
    return motion.kind === 'picking'
      ? slotPose(motion.source, slotCapacities(ruleset))
      : movingDebtCardFocusPose
  }

  function motionDebt(motion: MovingDebtCardState) {
    const zone =
      motion.kind === 'placing' || motion.kind === 'dealing'
        ? motion.destination.zone
        : motion.source.zone
    return zoneDebts(game, zone).find((debt) => debt.id === motion.debtId)
  }

  /** Committed debts plus ghosts still departing from this zone. */
  function shownDebts(zone: ZoneId) {
    const ghosts = directorState.ghostDebts.filter((ghost) => ghost.zone === zone)
    return [...zoneDebts(game, zone), ...ghosts.map(({ debt }) => debt)]
  }

  /** Slot contents, with cellar values that wait for their beat in a turn update. */
  function slotDebts(zone: ZoneId) {
    return assignedSlotDebts(slotLayout[zone], shownDebts(zone)).map((debt) =>
      debt && directorState.shownDebtValues[debt.id] !== undefined
        ? { ...debt, value: directorState.shownDebtValues[debt.id] }
        : debt,
    )
  }
</script>

{#snippet zoneHeader(zone: ZoneId)}
  <ZoneHeader {zone} onHelp={playState.isZoneHelpShown ? () => openZoneHelp(zone) : undefined} />
{/snippet}

<div
  class="room"
  style={roomStyle()}
  bind:this={room}
  {@attach cancelSelectionOnOutsideClick}
  {@attach navigateWithKeys}
>
  <Fireplace isAnimated={!settingsState.reduceEffects} />
  <!-- Zones in keyboard (Tab) order: ceiling, fridge, fire, cellar, desk. Paint order
       comes from the layer z-indexes, and the desk is the front-most zone anyway. -->
  <div class="ceiling-placement" style:--zone-entrance-delay={zoneEntranceDelay('ceiling')}>
    <CeilingZone
      capacity={ruleset.zones.ceiling.capacity}
      slotDebts={slotDebts('ceiling')}
      hiddenDebtIds={activeDebtIds()}
      showsTargets={showsTargets()}
      isLegalZone={isLegalZone('ceiling')}
      blockingTrait={blockingTrait('ceiling')}
      onTargetSelect={targetSelect('ceiling')}
      hintValue={ceilingRequiredValue(game) ?? undefined}
    />
  </div>
  <div class="fridge-placement" style:--zone-entrance-delay={zoneEntranceDelay('fridge')}>
    <FridgeZone
      capacity={ruleset.zones.fridge.capacity}
      slotDebts={slotDebts('fridge')}
      hiddenDebtIds={activeDebtIds()}
      showsTargets={showsTargets()}
      isLegalZone={isLegalZone('fridge')}
      blockingTrait={blockingTrait('fridge')}
      onTargetSelect={targetSelect('fridge')}
    />
    <!-- In the zone's plane, so it follows its perspective. -->
    <div class="zone-header-in-plane zone-header-in-plane--fridge">
      {@render zoneHeader('fridge')}
    </div>
  </div>
  <FridgeDoor
    isOpen={game.zones.fridge.isOpen}
    frame={directorState.fridgeDoorFrame}
    onReady={markFridgeDoorReady}
  />
  <div class="fridge-control-placement">
    {#if !game.zones.fridge.isOpen && !directorState.isFridgeDoorAnimating}
      <!-- Hidden as soon as the door starts opening, back once it has closed. -->
      <div
        class="fridge-gauge-slot"
        style:top={`${fridgeGaugeLayout.y}px`}
        style:left={`${fridgeGaugeLayout.x}px`}
        style:width={`${fridgeGaugeLayout.width}px`}
        style:height={`${fridgeGaugeLayout.height}px`}
      >
        <FridgeGauge
          progress={directorState.shownFreezeProgress ?? game.zones.fridge.freezeProgress}
          total={ruleset.zones.fridge.freezeTurns}
        />
      </div>
    {/if}
    <div
      class="fridge-control-slot"
      style:top={`${fridgeControlLayout.y}px`}
      style:left={`${fridgeControlLayout.x}px`}
      style:width={`${fridgeControlLayout.width}px`}
      style:height={`${fridgeControlLayout.height}px`}
    >
      <FridgeControl
        isOpen={game.zones.fridge.isOpen}
        isReady={isFridgeDoorReady}
        isAnimating={directorState.isFridgeDoorAnimating}
        onRequest={requestFridgeDoorToggle}
      />
    </div>
  </div>
  <div class="fire-placement" style:--zone-entrance-delay={zoneEntranceDelay('fire')}>
    <FireZone
      capacity={ruleset.zones.fire.capacity}
      slotDebts={slotDebts('fire')}
      hiddenDebtIds={activeDebtIds()}
      showsTargets={showsTargets()}
      isLegalZone={isLegalZone('fire')}
      blockingTrait={blockingTrait('fire')}
      onTargetSelect={targetSelect('fire')}
      burnProgress={new Map([
        ...game.zones.fire.debts.map(({ debt, burnProgress }): [string, number] => [
          debt.id,
          burnProgress,
        ]),
        // Pre-turn values, including debts that burnt out and are now ghosts.
        ...Object.entries(directorState.shownBurnProgress),
      ])}
      turnsPerValue={ruleset.zones.fire.turnsPerValue}
      tuckedGaugeDebtIds={directorState.tuckedGaugeDebtIds}
    />
  </div>
  <div class="cellar-placement" style:--zone-entrance-delay={zoneEntranceDelay('cellar')}>
    <CellarZone
      capacity={ruleset.zones.cellar.capacity}
      slotDebts={slotDebts('cellar')}
      hiddenDebtIds={activeDebtIds()}
      showsTargets={showsTargets()}
      onSelectDebt={isFocusFree() && !isInputBlocked()
        ? (debtId, index) => selectDebt({ zone: 'cellar', index }, debtId)
        : undefined}
      isLegalZone={isLegalZone('cellar')}
      blockingTrait={blockingTrait('cellar')}
      onTargetSelect={targetSelect('cellar')}
    />
    <!-- In the zone's plane, so it follows its perspective. -->
    <div class="zone-header-in-plane zone-header-in-plane--cellar">
      {@render zoneHeader('cellar')}
    </div>
  </div>
  <div class="desk-placement" style:--zone-entrance-delay={zoneEntranceDelay('desk')}>
    <DeskZone
      capacity={ruleset.turn.debtsDealt}
      slotDebts={slotDebts('desk')}
      hiddenDebtIds={activeDebtIds()}
      showsTargets={showsTargets()}
      onSelectDebt={isFocusFree() && !isInputBlocked()
        ? (debtId, index) => selectDebt({ zone: 'desk', index }, debtId)
        : undefined}
    />
  </div>
  <!-- Flat over the zones, under moving cards and the zone light. -->
  {#each Object.entries(flatZoneHeaderLayouts) as [zone, anchor] (zone)}
    <div
      class="zone-header-placement"
      class:zone-header-placement--below={anchor.side === 'below'}
      style:left={`${anchor.x}px`}
      style:top={`${anchor.y}px`}
    >
      {@render zoneHeader(zone as ZoneId)}
    </div>
  {/each}
  <!-- The top layer: it dims everything but the lit zone. -->
  <ZoneSpotlight zone={directorState.resolvingZone} fade={directorState.zoneLightFade} />
  {#each directorState.movingDebtCards as motion (motion.debtId)}
    <MovingDebtCard
      debt={motionDebt(motion)}
      pose={motionPose(motion)}
      onReady={(view) => registerMovingDebtCard(motion.debtId, view, motionPose(motion))}
    />
  {/each}
</div>

<style>
  /*
   * Slots enter once per scene from near the end of the shell-to-play
   * transition, zone after zone, staggered by their index within each zone.
   */
  :global(.scene-slot-entrance) {
    animation: scene-slot-enter var(--slot-entrance-duration) cubic-bezier(0.22, 0.61, 0.36, 1) both;
    animation-delay: calc(
      var(--shell-to-play-duration) - var(--slot-entrance-lead) + var(--zone-entrance-delay) +
        var(--slot-index) * var(--slot-entrance-gap)
    );
  }

  @keyframes -global-scene-slot-enter {
    from {
      opacity: 0;
      scale: 0.85;
    }
  }

  .room {
    position: absolute;
    inset: 0;
    width: 1120px;
    height: 720px;
    perspective: var(--camera-perspective);
    perspective-origin: var(--camera-origin);

    /*
     * Paint order of the scene, back to front (the background is the frame
     * behind the room). Every layer isolates its own z-indexes.
     */
    --layer-fireplace: 0;
    --layer-slots: 1;
    --layer-ceiling: 2;
    --layer-fridge-door: 3;
    --layer-fridge-control: 4;
    --layer-zone-headers: 5;
    --layer-motion: 6;
    --layer-zone-light: 7;
  }

  .desk-placement,
  .fridge-placement,
  .fridge-control-placement,
  .ceiling-placement,
  .fire-placement,
  .cellar-placement {
    position: absolute;
    z-index: var(--layer-slots);
    isolation: isolate;
  }

  /* Ropes and clamps hang over the slots. */
  .ceiling-placement {
    z-index: var(--layer-ceiling);
  }

  .desk-placement {
    top: var(--desk-y);
    left: var(--desk-x);
    width: var(--desk-width);
    height: var(--desk-height);
    transform: rotateX(var(--desk-rotation));
    transform-origin: var(--desk-origin);
  }

  .fridge-placement,
  .fridge-control-placement {
    top: var(--fridge-y);
    left: var(--fridge-x);
    width: var(--fridge-width);
    height: var(--fridge-height);
    transform: rotateY(var(--fridge-rotation)) scale(var(--fridge-scale));
    transform-origin: var(--fridge-origin);
  }

  .fridge-control-placement {
    z-index: var(--layer-fridge-control);
    pointer-events: none;
  }

  .fridge-control-slot,
  .fridge-gauge-slot {
    position: absolute;
  }

  .fridge-control-slot :global(.fridge-control) {
    pointer-events: auto;
  }

  /* Anchored by its bottom centre (top centre below the ceiling). */
  .zone-header-placement {
    position: absolute;
    z-index: var(--layer-zone-headers);
    translate: -50% -100%;
  }

  .zone-header-placement--below {
    translate: -50% 0;
  }

  .zone-header-in-plane {
    position: absolute;
    bottom: calc(100% + var(--zone-header-gap, 8px));
    left: 50%;
    z-index: 1;
    translate: -50% 0;
  }

  /*
   * Gaps in each zone's plane units, calibrated so both headers sit at the same
   * height on screen; the cellar's clears the dark door, on the light wall.
   */
  .zone-header-in-plane--fridge {
    --zone-header-gap: 14px;
  }

  .zone-header-in-plane--cellar {
    --zone-header-gap: 30px;
  }

  .ceiling-placement {
    top: var(--ceiling-y);
    left: var(--ceiling-x);
    width: var(--ceiling-width);
    height: var(--ceiling-height);
  }

  .fire-placement {
    top: var(--fire-y);
    left: var(--fire-x);
    width: var(--fire-width);
    height: var(--fire-height);
  }

  .cellar-placement {
    top: var(--cellar-y);
    left: var(--cellar-x);
    width: var(--cellar-width);
    height: var(--cellar-height);
    transform: rotateY(var(--cellar-rotation)) scale(var(--cellar-scale));
    transform-origin: var(--cellar-origin);
  }
</style>
