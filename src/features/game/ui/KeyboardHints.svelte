<script lang="ts">
  import { tick } from 'svelte'
  import { heldDebtId, selectedDebtId } from '../director'
  import { canEndTurn, zoneDebts, zoneIds } from '../engine'
  import { isInputBlocked, legalSelectedDebtDestinations } from '../play-actions'
  import { playState } from '../play-state.svelte'
  import { runState } from '../run-state.svelte'
  import {
    focusedDebtId,
    focusedTarget,
    fridgeDoorKey,
    type FocusedTarget,
  } from '../scene/scene-keyboard'
  import { settingsState } from '../../settings/settings-state.svelte'
  import Kbd from '../../../shared/ui/Kbd.svelte'
  import { debtTraitNames, debtTraitRule } from '../zone-help'
  import { debtTraitSymbols } from '../scene/debt-trait-icons'

  type Hint = { key: string; action: string }

  /** Read from the DOM on focus changes, and after a selection changes which slots are legal. */
  let focus = $state<FocusedTarget>(null)
  let focusedDebt = $state<string | null>(null)

  function readFocus() {
    focus = focusedTarget()
    focusedDebt = focusedDebtId()
  }

  $effect(() => {
    heldDebtId()
    legalSelectedDebtDestinations()
    void tick().then(readFocus)
  })

  /**
   * The trait of the card in hand, or else of the one a keyboard player could
   * pick. A click also moves the browser's focus, so it does not count.
   */
  const shownTrait = $derived.by(() => {
    const { game } = runState
    const focusedCard = playState.isUsingKeyboard && focus === 'card' ? focusedDebt : null
    const debtId = selectedDebtId() ?? focusedCard
    if (!game || debtId === null) return undefined
    return zoneIds.flatMap((zone) => zoneDebts(game, zone)).find(({ id }) => id === debtId)?.trait
  })

  /**
   * The actions a key does now, or as soon as a picked card is held; moving with
   * the arrows goes without saying. Space works too, but only Enter is shown.
   */
  const hints = $derived.by(() => {
    const { game, ruleset } = runState
    if (!game || !ruleset || isInputBlocked()) return []

    const fridgeDoorHint: Hint = {
      key: fridgeDoorKey,
      action: `${game.zones.fridge.isOpen ? 'fermer' : 'ouvrir'} le frigo`,
    }
    const cancelHint: Hint = { key: 'Échap', action: 'annuler' }
    // Already while the card travels to the hand, so the line changes only once.
    if (selectedDebtId() !== null) {
      return [{ key: 'Entrée', action: 'valider' }, cancelHint, fridgeDoorHint]
    }

    const available = [fridgeDoorHint]
    if (focus === 'card') available.unshift({ key: 'Entrée', action: 'sélectionner' })
    if (focus === null && canEndTurn(game, ruleset)) {
      available.unshift({ key: 'Entrée', action: 'fin du tour' })
    }
    return available
  })
</script>

<svelte:window onfocusin={readFocus} onfocusout={readFocus} />

<div class="play-hints" aria-live="polite">
  <!-- Shown to a keyboard player only: a pointer press, and the focus it moves, hide it. -->
  {#if playState.isUsingKeyboard && settingsState.showKeyboardHints}
    {#each hints as { key, action } (`${key} ${action}`)}
      <p class="play-hint"><Kbd {key} /> {action}</p>
    {/each}
  {/if}
  <!-- Then the handled card's trait, unless turned off in the settings. -->
  {#if settingsState.showTraitHints && shownTrait}
    <p class="play-hint trait-hint">
      <!-- The symbol of the cards' shield, so the player links it to the trait's name. -->
      <img class="trait-hint__icon" src={debtTraitSymbols[shownTrait]} alt="" />
      <span><strong>{debtTraitNames[shownTrait]}</strong> – {debtTraitRule(shownTrait)}</span>
    </p>
  {/if}
</div>

<style>
  /* Bottom centre, on one line: the keyboard hints first, then the trait. */
  .play-hints {
    position: fixed;
    bottom: calc(6px + var(--safe-bottom));
    left: 50%;
    z-index: 1;
    display: flex;
    gap: 2px;
    pointer-events: none;
    transform: translateX(-50%);
  }

  .play-hint {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 0;
    padding: 3px 6px;
    border-radius: 8px;
    background: rgb(0 0 0 / 50%);
    color: var(--color-white);
    font-family: var(--font-letters);
    font-size: calc(0.85 * var(--font-size-text));
    white-space: nowrap;
  }

  .trait-hint__icon {
    width: 1.125em;
    height: 1.125em;
  }
</style>
