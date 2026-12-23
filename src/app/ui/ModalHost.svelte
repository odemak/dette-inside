<script lang="ts">
  import { closeModal } from '../app-actions'
  import { appState } from '../app-state.svelte'
  import AboutModal from '../../features/about/ui/AboutModal.svelte'
  import AuthModal from '../../features/auth/ui/AuthModal.svelte'
  import ProfileModal from '../../features/profile/ui/ProfileModal.svelte'
  import RankingsModal from '../../features/rankings/ui/RankingsModal.svelte'
  import SettingsModal from '../../features/settings/ui/SettingsModal.svelte'
  import Button from '../../shared/ui/Button.svelte'
  import type { ModalName } from '../app-state.svelte'

  const modalLabels: Record<ModalName, string> = {
    about: 'À propos',
    auth: 'Votre compte',
    profile: 'Progression',
    rankings: 'Classements',
    settings: 'Paramètres',
  }
</script>

{#if appState.modal}
  <div class="modal-backdrop">
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modalLabels[appState.modal.name]}
      class:modal--large={appState.modal.size === 'large'}
      class:modal--small={appState.modal.size === 'small'}
      class="modal"
    >
      {#if appState.modal.name === 'about'}
        <AboutModal />
      {:else if appState.modal.name === 'auth'}
        <AuthModal />
      {:else if appState.modal.name === 'profile'}
        <ProfileModal />
      {:else if appState.modal.name === 'rankings'}
        <RankingsModal />
      {:else}
        <SettingsModal />
      {/if}

      <div class="modal-host__footer">
        <Button label="Fermer" size="small" color="secondary" onclick={closeModal} />
      </div>
    </div>
  </div>
{/if}

<style>
  /* Always in view, over the content that scrolls; it covers the modal's 24px padding. */
  .modal-host__footer {
    position: sticky;
    bottom: -24px;
    display: flex;
    justify-content: flex-end;
    margin: auto -24px -24px;
    padding: 8px 24px 24px;
    background: white;
  }

  .modal-host__footer :global(.button) {
    width: 120px;
  }
</style>
