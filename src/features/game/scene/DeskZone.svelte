<script lang="ts">
  import type { Debt } from '../engine'
  import DebtSlot from './DebtSlot.svelte'
  import { deskSlotPlacements } from './slot-layout'

  let {
    capacity,
    slotDebts,
    hiddenDebtIds = [],
    onSelectDebt,
    showsTargets,
  }: {
    capacity: number
    slotDebts: Array<Debt | undefined>
    hiddenDebtIds?: string[]
    onSelectDebt?: (debtId: string, index: number) => void
    showsTargets: boolean
  } = $props()
</script>

<div class="desk-zone">
  {#each deskSlotPlacements(capacity) as placement, index (index)}
    {@const slotDebt = slotDebts[index]}
    <div
      class="desk-slot scene-slot-entrance"
      style:--slot-index={index}
      style:top={`${placement.y}px`}
      style:left={`${placement.x}px`}
    >
      <DebtSlot
        zoneLabel="Bureau"
        debt={hiddenDebtIds.includes(slotDebt?.id ?? '') ? undefined : slotDebt}
        {showsTargets}
        onClick={slotDebt && onSelectDebt ? () => onSelectDebt(slotDebt.id, index) : undefined}
      />
    </div>
  {/each}
</div>

<style>
  .desk-zone {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .desk-slot {
    position: absolute;
    width: 60px;
    height: 90px;
  }
</style>
