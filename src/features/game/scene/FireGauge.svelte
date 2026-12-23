<script lang="ts">
  /**
   * Burn progress of one fire debt, drawn on the slot's two appendages: a
   * vertical bar of one block per burning turn and a `progress/total` label.
   * Tucked behind the card until the director slides it out.
   */
  let {
    debtId,
    progress,
    total,
    isTucked = false,
  }: { debtId: string; progress: number; total: number; isTucked?: boolean } = $props()

  const blocks = $derived(Array.from({ length: total }, (_, index) => index < progress))
</script>

<div class="fire-gauge" class:fire-gauge--tucked={isTucked} data-fire-gauge-root={debtId}>
  <div class="fire-gauge__bar" data-fire-gauge={debtId}>
    {#each blocks as isFull, index (index)}
      <span class="fire-gauge__block" class:fire-gauge__block--full={isFull}></span>
    {/each}
  </div>
  <div class="fire-gauge__label" data-fire-gauge={debtId}>
    <span class="fire-gauge__number">{progress}</span>
    <span class="fire-gauge__separator">/</span>
    <span class="fire-gauge__number">{total}</span>
  </div>
</div>

<style>
  .fire-gauge {
    position: absolute;
    top: 0;
    left: 0;
    /* Centre of the card (slot 48 × 48, card on its right 32 px), for scaling out. */
    transform-origin: 32px 24px;
    display: flex;
    flex-direction: column;
    width: 20px;
    height: 48px;
  }

  /* Hidden behind the card; the slide recipes animate from or to here. */
  .fire-gauge--tucked .fire-gauge__bar,
  .fire-gauge--tucked .fire-gauge__label {
    transform: translateX(18px);
  }

  .fire-gauge__bar {
    box-sizing: border-box;
    display: flex;
    flex-direction: column-reverse;
    gap: 1px;
    width: 12px;
    height: 36px;
    margin-left: 4px;
    padding: 1px;
    border-radius: 3px 3px 0 0;
    background-color: #191414;
  }

  .fire-gauge__block {
    flex: 1;
    background-color: #5e311c;
  }

  .fire-gauge__block:last-child {
    border-radius: 2px 2px 0 0;
  }

  .fire-gauge__block--full {
    background-color: #ffbc36;
  }

  .fire-gauge__label {
    box-sizing: border-box;
    display: flex;
    width: 16px;
    height: 12px;
    padding: 0 1px;
    border-radius: 3px 0 0 3px;
    background-color: #191414;
    color: #ffbc36;
    font-family: 'Arial Narrow', sans-serif;
    font-size: 9px;
    font-weight: 700;
    line-height: 12px;
    text-align: center;
  }

  .fire-gauge__number {
    width: 5px;
  }

  .fire-gauge__separator {
    width: 4px;
  }
</style>
