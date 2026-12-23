<script lang="ts">
  import Button from '../../shared/ui/Button.svelte'
  import Dialog from '../../shared/ui/Dialog.svelte'
  import { cancelSaveDeletion, confirmSaveDeletion } from '../app-actions'
</script>

<!-- Cancel comes first, so it gets the focus: the safe choice. -->
<Dialog title="Supprimer la sauvegarde ?" role="alertdialog">
  <p>La partie en cours sera définitivement perdue.</p>
  {#snippet actions()}
    <Button label="Annuler" color="secondary" onclick={cancelSaveDeletion} />
    <Button label="Supprimer" onclick={confirmSaveDeletion} />
  {/snippet}
</Dialog>
