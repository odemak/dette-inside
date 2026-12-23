<script lang="ts">
  import Button from '../../shared/ui/Button.svelte'
  import Dialog from '../../shared/ui/Dialog.svelte'
  import { abandonPlay, cancelAbandon } from '../app-actions'
</script>

<!-- Cancel comes first, so it gets the focus: the safe choice. -->
<Dialog title="Abandonner la partie ?" role="alertdialog">
  <p>La partie en cours et sa sauvegarde seront définitivement perdues.</p>
  {#snippet actions()}
    <Button label="Annuler" color="secondary" onclick={cancelAbandon} />
    <Button label="Abandonner" onclick={abandonPlay} />
  {/snippet}
</Dialog>
