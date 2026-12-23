<script lang="ts">
  import type { Debt, DebtTrait } from '../engine'
  import DebtSlot from './DebtSlot.svelte'
  import { fridgeSlotPlacements } from './slot-layout'

  let {
    capacity,
    slotDebts,
    hiddenDebtIds = [],
    isLegalZone = false,
    onTargetSelect,
    showsTargets,
    blockingTrait,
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
  } = $props()
</script>

<div class="fridge-zone">
  {#each fridgeSlotPlacements(capacity) as placement, index (index)}
    {@const slotDebt = slotDebts[index]}
    {@const canTarget = slotDebt === undefined && isLegalZone}
    <div
      class="fridge-slot scene-slot-entrance"
      style:--slot-index={index}
      style:top={`${placement.y}px`}
      style:left={`${placement.x}px`}
    >
      <DebtSlot
        zoneLabel="Frigo"
        debt={hiddenDebtIds.includes(slotDebt?.id ?? '') ? undefined : slotDebt}
        isLegalTarget={canTarget}
        {showsTargets}
        {blockingTrait}
        onClick={canTarget && onTargetSelect ? () => onTargetSelect(index) : undefined}
      />
    </div>
  {/each}
</div>

<style>
  .fridge-zone {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 22px 26px 61px 39px;
  }

  .fridge-slot {
    position: absolute;
    width: 32px;
    height: 48px;
  }
</style>
