<script lang="ts" module>
  /**
   * One colour per debt value, from amber (1) to the brand red (7) and darker
   * crimson (9): the warmer and darker, the heavier the debt.
   */
  const debtColors = [
    '#d99a0b',
    '#df8a17',
    '#e2781f',
    '#e46526',
    '#e4522b',
    '#e4422f',
    '#e33334',
    '#bf2530',
    '#951a2a',
  ]

  function debtColor(value: number) {
    return debtColors[Math.min(Math.max(Math.round(value), 1), debtColors.length) - 1]
  }
</script>

<script lang="ts">
  import { plural } from '../../../platform/i18n/i18n'
  import type { DebtTrait } from '../engine'
  import { debtTraitShields } from './debt-trait-icons'

  /** `hint`: the outline-only card an empty slot shows for a required value. */
  let {
    value,
    trait,
    isHint = false,
  }: { value: number; trait?: DebtTrait; isHint?: boolean } = $props()
</script>

<div
  class="debt-card"
  class:debt-card--hint={isHint}
  class:debt-card--trait={trait !== undefined}
  style:--debt-color={debtColor(value)}
>
  <strong class="debt-card__value">{value}</strong>
  <span class="debt-card__unit">{plural(value, 'Md', 'Mds')} €</span>
  {#if trait}
    <span class="debt-card__trait" style:background-image={`url("${debtTraitShields[trait]}")`}
    ></span>
  {/if}
</div>

<style>
  /*
   * Sizes follow the card design at a 40 px reference width (32 px value,
   * 12 px unit) and scale with the rendered card through container units.
   */
  /* A tap that misses never selects the card's text. */
  .debt-card {
    position: relative;
    user-select: none;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 3px;
    background: white;
    /* A thin inner shade along the bottom edge. */
    box-shadow: inset 0 calc(-2 / 40 * 100cqw) 0 rgb(0 0 0 / 20%);
    color: var(--debt-color);
    font-family: var(--font-numbers);
  }

  /*
   * A special debt: a red inner border, 2.5 px at the 40 px reference. The card
   * radius grows with it so the border's inner corners stay round
   * (inner radius = outer radius − thickness).
   */
  .debt-card--trait {
    border: calc(2.5 / 40 * 100cqw) solid var(--color-red);
    border-radius: calc(5 / 40 * 100cqw);
  }

  /* Offsets count from inside the border: 4 px past the card's outer edge. */
  .debt-card__trait {
    position: absolute;
    top: calc(-6.5 / 40 * 100cqw);
    right: calc(-6.5 / 40 * 100cqw);
    z-index: 1;
    width: calc(20 / 40 * 100cqw);
    height: calc(20 / 40 * 100cqw);
    background: center / contain no-repeat;
    filter: drop-shadow(0 calc(1 / 40 * 100cqw) calc(1 / 40 * 100cqw) rgb(0 0 0 / 35%));
  }

  .debt-card--hint {
    background: none;
    box-shadow: none;
    color: #ffffff;
  }

  .debt-card--hint .debt-card__unit {
    color: #ffffff;
  }

  .debt-card__value {
    font-size: calc(32 / 40 * 100cqw);
    font-weight: 700;
    line-height: 0.85;
  }

  .debt-card__unit {
    color: #3d3535;
    font-size: calc(12 / 40 * 100cqw);
    font-weight: 400;
    line-height: 1;
    white-space: nowrap;
  }
</style>
