<script lang="ts">
  import Button from '../../../shared/ui/Button.svelte'

  let {
    isOpen,
    isReady,
    isAnimating,
    onRequest,
  }: {
    isOpen: boolean
    isReady: boolean
    isAnimating: boolean
    onRequest: () => void
  } = $props()
</script>

{#if !isAnimating}
  <!-- Fills its 96 × 32 scene slot. -->
  <div class="fridge-control">
    <Button
      label={isOpen ? 'Fermer' : 'Ouvrir'}
      size="small"
      color="ice"
      disabled={!isReady}
      tabindex={-1}
      onclick={onRequest}
    />
  </div>
{/if}

<style>
  /* Canvas units: the scene already scales. */
  .fridge-control {
    --button-small: 16px;
  }
</style>
