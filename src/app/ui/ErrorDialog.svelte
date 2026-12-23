<script lang="ts">
  import Button from '../../shared/ui/Button.svelte'
  import Dialog from '../../shared/ui/Dialog.svelte'
</script>

<!-- After an unexpected error, only a reload gets the game back: each move is already saved. -->
<Dialog title="Une erreur est survenue" role="alertdialog">
  <p>
    Le jeu a rencontré un problème inattendu. Rechargez la page pour reprendre votre partie là où
    vous l’avez laissée.
  </p>
  {#snippet actions()}
    <Button label="Recharger" onclick={() => location.reload()} />
  {/snippet}
</Dialog>
