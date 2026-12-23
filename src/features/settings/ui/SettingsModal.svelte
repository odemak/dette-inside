<script lang="ts">
  import AudioSettings from '../../../platform/audio/ui/AudioSettings.svelte'
  import Checkbox from '../../../shared/ui/Checkbox.svelte'
  import { settingsState } from '../settings-state.svelte'
</script>

<h2>Paramètres</h2>
<section>
  <h3>Volume</h3>
  <AudioSettings />
</section>
<section>
  <h3>Jeu</h3>
  <Checkbox
    label="Confirmer l'ouverture du frigo"
    bind:checked={settingsState.confirmFridgeOpening}
  />
  <Checkbox label="Montrer les raccourcis clavier" bind:checked={settingsState.showKeyboardHints} />
  <Checkbox
    label="Montrer les descriptions des dettes spéciales"
    bind:checked={settingsState.showTraitHints}
  />
  <Checkbox label="Montrer les conseils de jeu" bind:checked={settingsState.showAdvice} />
  <Checkbox label="Activer le tutoriel" bind:checked={settingsState.showTutorial} />
  <Checkbox
    label="Réduire les animations (pour les appareils lents)"
    bind:checked={settingsState.reduceEffects}
  />
  <Checkbox label="Envoyer des statistiques anonymes" bind:checked={settingsState.sendStatistics} />
</section>
