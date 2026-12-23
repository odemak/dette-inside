<script lang="ts">
  import { moveDialogFocus } from './dialog-keyboard'
  import { appState } from './app-state.svelte'
  import { completePlayTransition, handleEscape, shownTutorialStep } from './app-actions'
  import { playAppSound } from './app-sounds'
  import { unlockAudio } from '../platform/audio/audio'
  import { loadSavedRun } from '../features/game/run-actions'
  import { loadSettings, persistSettings } from '../features/settings/settings-actions'
  import { recordError } from '../features/stats/stats-api'
  import AppToolbar from './ui/AppToolbar.svelte'
  import ModalHost from './ui/ModalHost.svelte'
  import PauseMenu from './ui/PauseMenu.svelte'
  import GameOverMenu from './ui/GameOverMenu.svelte'
  import { isInputBlocked } from '../features/game/play-actions'
  import { runState } from '../features/game/run-state.svelte'
  import { playState } from '../features/game/play-state.svelte'
  import FridgeConfirmDialog from '../features/game/ui/FridgeConfirmDialog.svelte'
  import ZoneHelpDialog from '../features/game/ui/ZoneHelpDialog.svelte'
  import TutorialDialog from '../features/game/ui/TutorialDialog.svelte'
  import ShellToPlayTransition from './ui/ShellToPlayTransition.svelte'
  import AbandonConfirmDialog from './ui/AbandonConfirmDialog.svelte'
  import PlayScreen from './ui/PlayScreen.svelte'
  import RotateDeviceScreen from './ui/RotateDeviceScreen.svelte'
  import SaveDeletionDialog from './ui/SaveDeletionDialog.svelte'
  import ShellScreen from './ui/ShellScreen.svelte'
  import ErrorDialog from './ui/ErrorDialog.svelte'
  import HomeScreenDialog from './ui/HomeScreenDialog.svelte'
  import LoadingScreen from './ui/LoadingScreen.svelte'
  import { boot } from './boot'

  loadSettings()
  loadSavedRun()
  boot()

  // Persisting to local storage is a side effect outside Svelte.
  $effect(persistSettings)

  /** The game-over menu waits for the last presentation of the run. */
  const isGameOverShown = $derived(runState.game?.status === 'finished' && !isInputBlocked())

  /** Waits for the scene entrance and the opening deal, so it never hides an animation. */
  const tutorialStep = $derived(shownTutorialStep())

  function onKeyDown(event: KeyboardEvent) {
    unlockAudio()
    playState.isUsingKeyboard = true
    if (event.key !== 'Escape') moveDialogFocus(event)
    // Held down, it leaves fullscreen: it must not open and close the menu meanwhile.
    else if (!event.repeat) handleEscape()
  }

  function onPointerDown() {
    unlockAudio()
    playState.isUsingKeyboard = false
  }

  /**
   * Any error nothing caught: the game may be stuck, so it says so. An error
   * event without an error object is no bug of the game's: a ResizeObserver
   * notice or another origin's script.
   */
  function onUnexpectedError(event: Event) {
    if (event instanceof ErrorEvent && !event.error) return
    // Only the first: the next ones often follow from it.
    if (!appState.hasFailed)
      recordError(
        event instanceof ErrorEvent ? event.error : (event as PromiseRejectionEvent).reason,
      )
    appState.hasFailed = true
  }

  /** Development only, so production builds leave it out. */
  const soundPanel = import.meta.env.DEV ? import('./dev/SoundPanel.svelte') : null

  /**
   * Interface buttons click. Scene slots, the fridge door and the HUD's end of
   * turn have their own game sounds instead.
   */
  function onClick(event: MouseEvent) {
    lastClickAt = event.timeStamp
    // Safari may only start audio once the finger is lifted, after `pointerdown`.
    unlockAudio()
    if (!(event.target instanceof Element)) return
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    if (button.closest('.debt-slot, .fridge-control, .hud__panel, .sound-panel')) return
    playAppSound('click')
  }

  /** When the last click happened, in `event.timeStamp` time. */
  let lastClickAt = -Infinity
  /** A dialog opened this soon after a click already has that click's sound. */
  const clickSoundWindow = 300

  /**
   * Which dialog is open, if any. Opening one plays its sound, unless a click
   * opened it: Escape for the pause menu, a key move to the fridge or the
   * tutorial's own start still do.
   */
  const openDialog = $derived(
    (appState.hasFailed ? 'error' : null) ??
      appState.modal?.name ??
      (appState.isAbandonConfirmOpen ? 'abandon-confirm' : null) ??
      (appState.isHomeScreenHelpOpen ? 'home-screen-help' : null) ??
      (appState.isPauseMenuOpen ? 'pause' : null) ??
      (appState.isSaveDeletionConfirmOpen ? 'save-deletion' : null) ??
      playState.helpZone ??
      (playState.isFridgeConfirmationOpen ? 'fridge-confirm' : null) ??
      (tutorialStep ? `tutorial-${tutorialStep}` : null),
  )
  $effect(() => {
    if (!openDialog || performance.now() - lastClickAt < clickSoundWindow) return
    playAppSound('dialog-open')
  })
</script>

<svelte:window
  onerror={onUnexpectedError}
  onunhandledrejection={onUnexpectedError}
  onkeydown={onKeyDown}
  onpointerdown={onPointerDown}
  onclickcapture={onClick}
/>

<!-- The frame keeps every layer within the scene's ratios (`global.css`). -->
<div class="app-frame">
  <!-- Under a dialog, the rest of the page is inert: no focus, click or key reaches it. -->
  {#if appState.screen !== 'loading'}
    <div class="app-layer" inert={openDialog !== null}>
      <AppToolbar />
    </div>
  {/if}

  {#if soundPanel}
    {#await soundPanel then { default: SoundPanel }}
      <SoundPanel />
    {/await}
  {/if}

  {#if appState.screen === 'loading'}
    <LoadingScreen />
  {:else if appState.screen === 'shell'}
    <div class="app-layer" inert={openDialog !== null}>
      <ShellScreen />
    </div>
    {#if appState.isSaveDeletionConfirmOpen}
      <SaveDeletionDialog />
    {/if}
  {:else}
    <div class="app-layer" inert={openDialog !== null || isGameOverShown}>
      <PlayScreen isEntering={appState.sceneTransition === 'shell-to-play'}>
        {#if appState.sceneTransition === 'shell-to-play'}
          <ShellToPlayTransition oncomplete={completePlayTransition} />
        {/if}
      </PlayScreen>
    </div>
    {#if appState.isPauseMenuOpen}
      <div class="app-layer" inert={appState.modal !== null || appState.isAbandonConfirmOpen}>
        <PauseMenu />
      </div>
      {#if appState.isAbandonConfirmOpen}
        <AbandonConfirmDialog />
      {/if}
    {/if}
    {#if tutorialStep && runState.ruleset}
      <TutorialDialog step={tutorialStep} ruleset={runState.ruleset} />
    {/if}
    {#if playState.helpZone && runState.ruleset}
      <ZoneHelpDialog zone={playState.helpZone} ruleset={runState.ruleset} />
    {/if}
    {#if playState.isFridgeConfirmationOpen && runState.game && runState.ruleset}
      <FridgeConfirmDialog game={runState.game} ruleset={runState.ruleset} />
    {/if}
    {#if isGameOverShown && runState.game}
      <div class="app-layer" inert={openDialog !== null}>
        <GameOverMenu game={runState.game} />
      </div>
    {/if}
  {/if}

  {#if appState.isHomeScreenHelpOpen}
    <HomeScreenDialog />
  {/if}
  <ModalHost />
  {#if appState.hasFailed}
    <ErrorDialog />
  {/if}
</div>

<RotateDeviceScreen />

<style>
  /* Only groups a layer for `inert`; its content keeps its own layout. */
  .app-layer {
    display: contents;
  }
</style>
