<script lang="ts">
  import type { Debt, DebtTrait } from '../engine'
  import DebtSlot from './DebtSlot.svelte'
  import { cellarSlotPlacements } from './slot-layout'

  let {
    capacity,
    slotDebts,
    hiddenDebtIds = [],
    onSelectDebt,
    isLegalZone = false,
    onTargetSelect,
    showsTargets,
    blockingTrait,
  }: {
    capacity: number
    slotDebts: Array<Debt | undefined>
    hiddenDebtIds?: string[]
    onSelectDebt?: (debtId: string, index: number) => void
    /** The selected debt may go to this zone: highlights its free slots. */
    isLegalZone?: boolean
    /** Set once the selected debt is held, when free slots become clickable. */
    onTargetSelect?: (index: number) => void
    showsTargets: boolean
    /** Set when the selected card's trait forbids this zone. */
    blockingTrait?: DebtTrait
  } = $props()
</script>

<div class="cellar-zone">
  {#each cellarSlotPlacements(capacity) as placement, index (index)}
    {@const slotDebt = slotDebts[index]}
    {@const canTarget = slotDebt === undefined && isLegalZone}
    <div
      class="cellar-slot scene-slot-entrance"
      style:--slot-index={index}
      style:top={`${placement.y}px`}
      style:left={`${placement.x}px`}
    >
      <DebtSlot
        zoneLabel="Cave"
        debt={hiddenDebtIds.includes(slotDebt?.id ?? '') ? undefined : slotDebt}
        onClick={slotDebt && onSelectDebt
          ? () => onSelectDebt(slotDebt.id, index)
          : canTarget && onTargetSelect
            ? () => onTargetSelect(index)
            : undefined}
        isLegalTarget={canTarget}
        {showsTargets}
        {blockingTrait}
      />
    </div>
  {/each}
</div>

<style>
  .cellar-zone {
    position: relative;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 11px 22px 57px 40px;
  }

  .cellar-slot {
    position: absolute;
    width: 32px;
    height: 48px;
  }
</style>
