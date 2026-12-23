<script lang="ts">
  import { openSettings, requestFullscreen } from '../app-actions'
  import { fullscreenState, isFullscreenOffered } from '../../platform/pwa/fullscreen.svelte'
  import fullscreenIcon from '../../assets/icons/fullscreen.svg'
  import { appState } from '../app-state.svelte'
  import { playState } from '../../features/game/play-state.svelte'
  import AudioSettings from '../../platform/audio/ui/AudioSettings.svelte'
  import gearIcon from '../../assets/icons/gear.svg'
  import soundIcon from '../../assets/icons/sound.svg'
  import Button from '../../shared/ui/Button.svelte'
  import { closeOnOutsideClick } from '../../shared/ui/outside-click'

  let audioMenuOpen = $state(false)
</script>

<header class="app-toolbar">
  {#if appState.screen === 'play'}
    <!-- Shows or hides the zones' "?" help buttons. -->
    <Button
      label="?"
      ariaLabel="Afficher l'aide"
      color="secondary"
      isRound
      isToggable
      pressed={playState.isZoneHelpShown}
      onclick={() => (playState.isZoneHelpShown = !playState.isZoneHelpShown)}
    />
  {/if}
  <!-- The button and its menu: a click anywhere else closes the menu. -->
  <div
    class="audio-menu"
    {@attach audioMenuOpen && closeOnOutsideClick(() => (audioMenuOpen = false))}
  >
    <Button
      label="Audio"
      icon={soundIcon}
      color="secondary"
      onclick={() => (audioMenuOpen = !audioMenuOpen)}
    />
    {#if audioMenuOpen}
      <div class="audio-dropdown">
        <AudioSettings />
      </div>
    {/if}
  </div>
  <Button label="Paramètres" icon={gearIcon} color="secondary" onclick={openSettings} />
  {#if isFullscreenOffered}
    <Button
      label="Plein écran"
      icon={fullscreenIcon}
      color="secondary"
      isToggable
      pressed={fullscreenState.isOn}
      onclick={requestFullscreen}
    />
  {/if}
</header>
