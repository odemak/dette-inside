<script lang="ts">
  import snowflakeIcon from '../../../assets/icons/snowflake.svg'

  /**
   * Freezing progress drawn over the fridge door, in the fridge's perspective
   * plane: one block per freezing turn, filled from the bottom, with a
   * snowflake under it.
   */
  let { progress, total }: { progress: number; total: number } = $props()

  const blocks = $derived(Array.from({ length: total }, (_, index) => index < progress))
</script>

<div class="fridge-gauge">
  {#each blocks as isFull, index (index)}
    <span
      class="fridge-gauge__block"
      class:fridge-gauge__block--full={isFull}
      class:fridge-gauge__block--bottom={index === 0}
      class:fridge-gauge__block--top={index === blocks.length - 1}
    ></span>
  {/each}
  <span class="fridge-gauge__icon" style:mask-image={`url("${snowflakeIcon}")`}></span>
</div>

<style>
  .fridge-gauge {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    width: 100%;
    height: 100%;
    padding: 2px;
    border-radius: 6px;
    background-color: #2b70ad;
    pointer-events: none;
  }

  .fridge-gauge__block {
    flex: 1;
    background-color: #205380;
  }

  .fridge-gauge__block--bottom {
    border-bottom-right-radius: 4px;
    border-bottom-left-radius: 4px;
  }

  .fridge-gauge__block--top {
    border-top-left-radius: 4px;
    border-top-right-radius: 4px;
  }

  .fridge-gauge__block--full {
    background-color: #b9e5ff;
  }

  /* Centred under the gauge, level with the door button beside it. */
  .fridge-gauge__icon {
    position: absolute;
    top: calc(100% + 8px);
    left: 50%;
    width: 20px;
    height: 20px;
    background-color: var(--color-white);
    opacity: 0.8;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
    transform: translateX(-50%);
  }
</style>
