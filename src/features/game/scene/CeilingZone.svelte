<script lang="ts">
  import ceilingClamp from '../../../assets/images/ceiling-clamp.svg'
  import ceilingRope from '../../../assets/images/ceiling-rope.svg'
  import type { Debt, DebtTrait } from '../engine'
  import DebtSlot from './DebtSlot.svelte'
  import { ceilingWrapperPlacements } from './slot-layout'

  let {
    capacity,
    slotDebts,
    hiddenDebtIds = [],
    isLegalZone = false,
    onTargetSelect,
    showsTargets,
    blockingTrait,
    hintValue,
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
    /** The value a started series requires, hinted in its empty slots. */
    hintValue?: number
  } = $props()
</script>

<div class="ceiling-zone">
  {#each ceilingWrapperPlacements(capacity) as placement, index (index)}
    {@const slotDebt = slotDebts[index]}
    {@const canTarget = slotDebt === undefined && isLegalZone}
    <div
      class="ceiling-slot scene-slot-entrance"
      style:--slot-index={index}
      style:top={`${placement.y}px`}
      style:left={`${placement.x}px`}
    >
      <div class="ceiling-slot__rope" style:background-image={`url("${ceilingRope}")`}></div>
      <img class="ceiling-slot__clamp" src={ceilingClamp} alt="" />
      <div class="ceiling-slot__debt">
        <DebtSlot
          zoneLabel="Plafond"
          debt={hiddenDebtIds.includes(slotDebt?.id ?? '') ? undefined : slotDebt}
          isLegalTarget={canTarget}
          {showsTargets}
          {blockingTrait}
          {hintValue}
          onClick={canTarget && onTargetSelect ? () => onTargetSelect(index) : undefined}
        />
      </div>
    </div>
  {/each}
</div>

<style>
  .ceiling-zone {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .ceiling-slot {
    position: absolute;
    width: 32px;
    height: 80px;
  }

  /* Ropes and clamps hang over the cards. */
  .ceiling-slot__clamp {
    position: absolute;
    z-index: 2;
    width: 32px;
    height: 34px;
  }

  /* Repeats from the top of the room to the clamp. */
  .ceiling-slot__rope {
    position: absolute;
    z-index: 2;
    top: -128px;
    left: 15px;
    width: 2px;
    height: 128px;
    background-repeat: repeat-y;
    background-size: 2px 16px;
  }

  .ceiling-slot__debt {
    position: absolute;
    z-index: 1;
    top: 32px;
    width: 32px;
    height: 48px;
  }
</style>
