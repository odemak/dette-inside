<script lang="ts">
  import { fade } from 'svelte/transition'
  import { quickFade } from '../../../shared/ui/transitions'
  import debtSlot from '../../../assets/images/debt-slot.svg'
  import type { Debt, DebtTrait } from '../engine'
  import DebtCard from './DebtCard.svelte'
  import { billions, debtTraitNames } from '../zone-help'
  import { debtTraitCrossedIcons } from './debt-trait-icons'

  let {
    zoneLabel,
    debt,
    onClick,
    isLegalTarget = false,
    showsTargets = false,
    hintValue,
    blockingTrait,
  }: {
    /** The zone's name, starting the slot's accessible name. */
    zoneLabel: string
    debt?: Debt
    /** Absent when the slot has no action; its clicks then reach the scene. */
    onClick?: () => void
    isLegalTarget?: boolean
    showsTargets?: boolean
    /** A value the slot requires, shown as a hint card while it is empty. */
    hintValue?: number
    /** The selected card's trait when it forbids this slot's zone, shown in the empty slot. */
    blockingTrait?: DebtTrait
  } = $props()

  const label = $derived(
    debt === undefined
      ? `${zoneLabel}, emplacement libre`
      : [
          `${zoneLabel}, dette de ${billions(debt.value)}`,
          debt.trait && debtTraitNames[debt.trait].toLowerCase(),
        ]
          .filter(Boolean)
          .join(', '),
  )
</script>

<button
  type="button"
  class="debt-slot"
  class:debt-slot--legal-target={isLegalTarget}
  class:debt-slot--forbidden-target={showsTargets && !isLegalTarget}
  onclick={onClick}
  aria-label={label}
  aria-disabled={onClick === undefined}
  tabindex={onClick === undefined ? -1 : undefined}
>
  <!--
    An empty slot shows one thing at most, fading in and out: the selected
    card's forbidding trait first, else the hint. The hint lives in the frame,
    so it follows its rest/legal/forbidden look.
  -->
  <span class="debt-slot__frame" style:background-image={`url("${debtSlot}")`}>
    {#if hintValue !== undefined && debt === undefined && !blockingTrait}
      <span class="debt-slot__hint" transition:fade={quickFade}>
        <DebtCard value={hintValue} isHint />
      </span>
    {/if}
  </span>
  {#if blockingTrait && debt === undefined}
    <span
      class="debt-slot__blocking-trait"
      style:background-image={`url("${debtTraitCrossedIcons[blockingTrait]}")`}
      transition:fade={quickFade}
    ></span>
  {/if}
  {#if debt}
    <div class="debt-slot__card" data-debt-id={debt.id}>
      <DebtCard value={debt.value} trait={debt.trait} />
    </div>
  {/if}
</button>

<style>
  .debt-slot {
    position: relative;
    display: block;
    padding: 0;
    border: 0;
    width: 100%;
    height: 100%;
    appearance: none;
    color: inherit;
    font: inherit;
    background-color: transparent;
  }

  /* Always passive; only a selected card's targets change its look. */
  .debt-slot__frame {
    position: absolute;
    inset: 0;
    border-radius: 4px;
    background-repeat: no-repeat;
    background-size: 100% 100%;
    opacity: 0.6;
    container-type: inline-size;
    transition:
      opacity 120ms ease-out,
      filter 120ms ease-out,
      scale 120ms ease-out;
  }

  /* Inactive slots stay real buttons so clicks reach the scene (cancel). */
  .debt-slot[aria-disabled='true'] {
    cursor: default;
  }

  .debt-slot:not([aria-disabled='true']) {
    cursor: pointer;
  }

  /*
   * Hovering a clickable slot lifts its card, or brightens a free legal
   * target. `translate` and `scale` leave `transform` to the card effects.
   */
  @media (hover: hover) {
    .debt-slot:not([aria-disabled='true']):hover .debt-slot__card {
      scale: 1.06;
    }

    .debt-slot--legal-target:not([aria-disabled='true']):hover .debt-slot__frame {
      scale: 1.06;
      filter: drop-shadow(0 0 7px rgb(255 255 255 / 95%));
    }
  }

  /*
   * Keyboard focus: the hover lift with a softer glow, and the app's focus
   * ring drawn on the lifted card or frame rather than the slot box.
   */
  .debt-slot:focus-visible {
    outline: none;
  }

  .debt-slot:focus-visible .debt-slot__card,
  .debt-slot:focus-visible .debt-slot__frame {
    scale: 1.06;
    border-radius: 4px;
    filter: drop-shadow(0 0 5px rgb(255 255 255 / 55%));
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .debt-slot--legal-target .debt-slot__frame {
    opacity: 1;
    filter: drop-shadow(0 0 4px rgb(255 255 255 / 75%));
  }

  .debt-slot--forbidden-target .debt-slot__frame {
    opacity: 0.3;
  }

  /* Explains why a free slot stays off: the shield of the trait that forbids it. */
  /* Fills the frame like the card it wraps, for its fade. */
  .debt-slot__hint {
    position: absolute;
    inset: 0;
  }

  .debt-slot__blocking-trait {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 50%;
    aspect-ratio: 1;
    background: center / contain no-repeat;
    opacity: 0.8;
    pointer-events: none;
  }

  .debt-slot__card {
    position: absolute;
    transition: scale 120ms ease-out;
    inset: 0;
    z-index: 1;
    container-type: inline-size;
  }
</style>
