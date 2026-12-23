<script lang="ts">
  import { untrack } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import type { Debt } from '../engine'
  import DebtCard from './DebtCard.svelte'
  import type { MovingDebtCardView } from './moving-debt-card'
  import type { SlotPose } from './slot-layout'

  let {
    debt,
    pose,
    onReady,
  }: {
    debt?: Debt
    pose: SlotPose
    onReady?: (view: MovingDebtCardView) => void
  } = $props()

  let lastDebt: Debt | undefined
  /** Retains the visual twin after an immediate engine update removes its debt. */
  const displayedDebt = $derived.by(() => {
    if (debt) lastDebt = debt
    return lastDebt
  })

  /** Hands the card's DOM layers to the director once, when the twin mounts. */
  const registerLayers: Attachment<HTMLDivElement> = (root) => {
    const view: MovingDebtCardView = {
      position: layer(root, 'position'),
      plane: layer(root, 'plane'),
      direction: layer(root, 'direction'),
      card: layer(root, 'card'),
    }
    untrack(() => onReady?.(view))
  }

  function layer(root: HTMLElement, name: keyof MovingDebtCardView): HTMLDivElement {
    const element = root.querySelector<HTMLDivElement>(`.moving-debt-card__${name}`)
    if (!element) throw new Error(`Moving debt card layer "${name}" is missing.`)
    return element
  }

  function planeTransform(pose: SlotPose) {
    return `rotateX(${pose.rotateX}deg) rotateY(${pose.rotateY}deg) rotateZ(${pose.rotateZ}deg) scale(${pose.scale})`
  }
</script>

<div class="moving-debt-card" {@attach registerLayers}>
  <div
    class="moving-debt-card__position"
    style:top={`${pose.y}px`}
    style:left={`${pose.x}px`}
    style:width={`${pose.width}px`}
    style:height={`${pose.height}px`}
  >
    <div
      class="moving-debt-card__plane"
      style:transform={planeTransform(pose)}
      style:transform-origin={`${pose.originX}px ${pose.originY}px`}
    >
      <div class="moving-debt-card__direction">
        <div class="moving-debt-card__card">
          {#if displayedDebt}
            <DebtCard value={displayedDebt.value} trait={displayedDebt.trait} />
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .moving-debt-card {
    position: absolute;
    inset: 0;
    z-index: var(--layer-motion);
    pointer-events: none;
    transform-style: preserve-3d;
  }

  .moving-debt-card__position {
    position: absolute;
    container-type: inline-size;
    transform-style: preserve-3d;
  }

  .moving-debt-card__plane,
  .moving-debt-card__direction,
  .moving-debt-card__card {
    width: 100%;
    height: 100%;
  }

  .moving-debt-card__plane,
  .moving-debt-card__direction {
    transform-style: preserve-3d;
  }
</style>
