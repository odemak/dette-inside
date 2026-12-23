<script lang="ts">
  import type { Debt, DebtTrait } from '../engine'
  import DebtSlot from './DebtSlot.svelte'
  import FireGauge from './FireGauge.svelte'
  import { fireWrapperPlacements } from './slot-layout'

  let {
    capacity,
    slotDebts,
    hiddenDebtIds = [],
    isLegalZone = false,
    onTargetSelect,
    showsTargets,
    blockingTrait,
    burnProgress,
    turnsPerValue,
    tuckedGaugeDebtIds = [],
  }: {
    capacity: number
    slotDebts: Array<Debt | undefined>
    hiddenDebtIds?: string[]
    /** The selected debt may go to this zone: highlights its free slots. */
    isLegalZone?: boolean
    /** Set once the selected debt is held, when free slots become clickable. */
    onTargetSelect?: (index: number) => void
    showsTargets: boolean
    /** Set when the selected card's trait forbids this zone. */
    blockingTrait?: DebtTrait
    /** Completed burning turns by debt ID; a departing ghost counts as fully burnt. */
    burnProgress: ReadonlyMap<string, number>
    turnsPerValue: number
    tuckedGaugeDebtIds?: string[]
  } = $props()
</script>

<div class="fire-zone">
  {#each fireWrapperPlacements(capacity) as placement, index (index)}
    {@const slotDebt = slotDebts[index]}
    {@const canTarget = slotDebt === undefined && isLegalZone}
    <div
      class="fire-slot scene-slot-entrance"
      style:--slot-index={index}
      style:top={`${placement.y}px`}
      style:left={`${placement.x}px`}
    >
      {#if slotDebt && !hiddenDebtIds.includes(slotDebt.id)}
        {@const total = slotDebt.value * turnsPerValue}
        <FireGauge
          debtId={slotDebt.id}
          progress={burnProgress.get(slotDebt.id) ?? total}
          {total}
          isTucked={tuckedGaugeDebtIds.includes(slotDebt.id)}
        />
      {/if}
      <div class="fire-slot__debt">
        <DebtSlot
          zoneLabel="Feu"
          debt={hiddenDebtIds.includes(slotDebt?.id ?? '') ? undefined : slotDebt}
          isLegalTarget={canTarget}
          {showsTargets}
          {blockingTrait}
          onClick={canTarget && onTargetSelect ? () => onTargetSelect(index) : undefined}
        />
      </div>
    </div>
  {/each}
</div>

<style>
  .fire-zone {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .fire-slot {
    position: absolute;
    width: 48px;
    height: 48px;
  }

  .fire-slot__debt {
    position: absolute;
    right: 0;
    z-index: 1;
    width: 32px;
    height: 48px;
  }
</style>
