<script lang="ts">
  import { askAbandon, closePauseMenu, leavePlay, openModal } from '../app-actions'
  import Button from '../../shared/ui/Button.svelte'

  /** Focuses the resume button so the default action is one key press away. */
  function focusFirstButton(menu: HTMLElement) {
    menu.querySelector('button')?.focus({ preventScroll: true })
  }
</script>

<div class="pause-backdrop">
  <div
    class="pause-menu"
    role="dialog"
    aria-modal="true"
    aria-label="Pause"
    {@attach focusFirstButton}
  >
    <Button label="Reprendre la partie" size="large" onclick={closePauseMenu} />
    <Button
      label="Paramètres"
      size="large"
      color="secondary"
      onclick={() => openModal('settings')}
    />
    <Button label="Sauvegarder et quitter" size="large" color="secondary" onclick={leavePlay} />
    <Button label="Abandonner la partie" size="large" color="secondary" onclick={askAbandon} />
  </div>
</div>

<style>
  .pause-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 16px;
    background: rgb(0 0 0 / 60%);
  }

  .pause-menu {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: min(100%, 320px);
  }
</style>
