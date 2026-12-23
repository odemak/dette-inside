<script lang="ts">
  import Button from '../../../shared/ui/Button.svelte'
  import Checkbox from '../../../shared/ui/Checkbox.svelte'
  import Dialog from '../../../shared/ui/Dialog.svelte'
  import type { Game, Ruleset } from '../engine'
  import { cancelFridgeOpening, confirmFridgeOpening } from '../play-actions'

  let { game, ruleset }: { game: Game; ruleset: Ruleset } = $props()

  let dontAskAgain = $state(false)
</script>

<!-- Cancel comes first, so it gets the focus: the safe choice. -->
<Dialog title="Ouvrir le frigo ?" role="alertdialog">
  <p>
    La congélation en cours ({game.zones.fridge.freezeProgress}/{ruleset.zones.fridge.freezeTurns} tours)
    sera perdue.
  </p>
  <Checkbox label="Ne plus me demander" bind:checked={dontAskAgain} />
  {#snippet actions()}
    <Button label="Annuler" color="secondary" onclick={cancelFridgeOpening} />
    <Button label="Ouvrir" onclick={() => confirmFridgeOpening(dontAskAgain)} />
  {/snippet}
</Dialog>
