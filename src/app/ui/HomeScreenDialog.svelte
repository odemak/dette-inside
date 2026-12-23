<script lang="ts">
  import { homeScreenOnly } from '../../platform/pwa/fullscreen.svelte'
  import Button from '../../shared/ui/Button.svelte'
  import Dialog from '../../shared/ui/Dialog.svelte'
  import { closeHomeScreenHelp } from '../app-actions'
</script>

<!-- The answer to the fullscreen button where only the home screen gives it. -->
<Dialog title="Information">
  <p>
    Le plein écran n'est pas disponible dans {homeScreenOnly?.browser} sur {homeScreenOnly?.system}.
  </p>
  <p>
    Pour jouer en plein écran, vous pouvez télécharger l'application : cliquez sur
    <strong>Partager</strong> puis <strong>Sur l'écran d'accueil</strong>.
  </p>
  {#snippet actions()}
    <Button label="Compris" onclick={closeHomeScreenHelp} />
  {/snippet}
</Dialog>
