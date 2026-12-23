<script lang="ts">
  import { askSaveDeletion, openModal, resumePlay, startPlay } from '../app-actions'
  import { canStartRun, setRunMode } from '../../features/game/run-actions'
  import { runState, type RunMode } from '../../features/game/run-state.svelte'
  import { defaultRuleset } from '../../features/rulesets/rulesets'
  import { formatDate } from '../../platform/i18n/i18n'
  import sceneBackground from '../../assets/images/play-background.svg'
  import Button from '../../shared/ui/Button.svelte'
  import logoDetteInside from '../../assets/images/logo-dette-inside.svg'
  import CanvasStage from './CanvasStage.svelte'
  import ShellToPlayTransition from './ShellToPlayTransition.svelte'

  const modes: { mode: RunMode; label: string; description: string }[] = [
    {
      mode: 'classic',
      label: 'Classique',
      description: 'Tant que vous n’êtes pas submergé, la partie continue !',
    },
    {
      mode: 'express',
      label: 'Express',
      description: `Résorbez un maximum de dette en ${defaultRuleset.modes.express.turns} tours !`,
    },
    { mode: 'daily', label: 'Défi du jour', description: 'Bientôt disponible.' },
  ]

  const selectedMode = $derived(modes.find(({ mode }) => mode === runState.mode))

  /** The saved run's start date, shown instead of the mode description. */
  const savedRunDate = $derived(
    runState.savedRun ? formatDate(runState.savedRun.save.startedAt, 'fr') : null,
  )
</script>

<main class="shell">
  <CanvasStage>
    <div class="static-play-scene">
      <div class="static-play-motion">
        <div class="static-play-frame" style:background-image={`url("${sceneBackground}")`}></div>
      </div>
    </div>
    <ShellToPlayTransition isStatic />
  </CanvasStage>
  <div class="shell-content">
    <div class="shell-main">
      <div class="shell-brand">
        <img class="shell-logo" src={logoDetteInside} alt="Dette Inside" />
        <p class="shell-baseline">Un jeu hors de l'arc républicain</p>
      </div>
      <figure class="shell-quote">
        <blockquote>
          <p>
            « Les titres de dette, vous les mettez au frigo, à la cave, pendus au plafond… Il suffit
            de les foutre au feu, et il n'y en aura plus. »
          </p>
        </blockquote>
        <figcaption>Jean-Luc Mélenchon</figcaption>
      </figure>

      <div class="shell-actions">
        <!-- A saved run replaces the mode description. -->
        {#if runState.savedRun}
          <p class="shell-saved-run">
            Partie en cours démarrée le {savedRunDate} –
            <button type="button" class="shell-saved-run__delete" onclick={askSaveDeletion}>
              supprimer la sauvegarde
            </button>
          </p>
        {:else}
          <p class="shell-mode">
            <span class="shell-mode__label">Mode {selectedMode?.label} : </span>
            <span class="shell-mode__description">{selectedMode?.description}</span>
          </p>
        {/if}

        <!-- While a run is saved, the modes stay visible but locked on its own. -->
        <div class="shell-modes">
          {#each modes as { mode, label } (mode)}
            <Button
              {label}
              color="secondary"
              size="medium"
              isToggable
              pressed={runState.mode === mode}
              disabled={runState.savedRun !== null}
              onclick={() => setRunMode(mode)}
            />
          {/each}
        </div>

        {#if runState.savedRun}
          <Button label="Reprendre la partie" size="large" onclick={resumePlay} />
        {:else}
          <Button
            label="Lancer la partie"
            size="large"
            disabled={!canStartRun()}
            onclick={startPlay}
          />
        {/if}
      </div>
    </div>

    <nav class="shell-footer" aria-label="Menu principal">
      <!-- Hidden until their features ship (V1); their modals already exist.
      <Button label="Classements" size="small" color="secondary" onclick={() => openModal('rankings')} />
      <Button label="Progression" size="small" color="secondary" onclick={() => openModal('profile')} />
      <Button label="Votre compte" size="small" color="secondary" onclick={openAuth} />
      -->
      <Button label="À propos" size="small" color="secondary" onclick={() => openModal('about')} />
    </nav>
  </div>
</main>

<style>
  /* The palace scene behind, in the shell-to-play transition's starting pose. */
  .static-play-scene,
  .static-play-motion,
  .static-play-frame {
    position: absolute;
    width: 1120px;
    height: 720px;
  }

  .static-play-scene,
  .static-play-motion {
    inset: 0;
  }

  .static-play-scene {
    background-color: #f2c9a7;
  }

  .static-play-motion {
    top: var(--shell-to-play-initial-top);
  }

  .static-play-frame {
    background-repeat: no-repeat;
    background-size: 100% 100%;
    transform: scale(var(--shell-to-play-initial-scale));
    transform-origin: center;
  }

  /* Spacing to adjust by screen size; the text sizes follow the app's (`global.css`). */
  .shell-content {
    --shell-top-margin: 8px;
    --shell-main-width: 480px;
    --shell-gap: 12px;
    --shell-logo-width: 100px;

    position: absolute;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--safe-top) calc(16px + var(--safe-right)) var(--safe-bottom)
      calc(16px + var(--safe-left));
    color: var(--color-blue);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    text-align: center;
  }

  .shell-content :is(p, figure, blockquote) {
    margin: 0;
  }

  .shell-main {
    display: flex;
    flex-direction: column;
    gap: var(--shell-gap);
    width: min(100%, var(--shell-main-width));
    margin-top: var(--shell-top-margin);
  }

  /* Logo and baseline read as one block: a fixed gap whatever the breakpoint. */
  .shell-brand {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .shell-logo {
    width: var(--shell-logo-width);
    max-width: 100%;
    margin: 0 auto;
  }

  .shell-baseline,
  .shell-mode__label {
    text-transform: uppercase;
  }

  /* Shown from the reference design up: smaller screens have no room for it. */
  .shell-quote {
    display: none;
    font-size: var(--font-size-subtitle);
    opacity: 0.5;
    /* text-shadow: -1px -1px 0 var(--color-white); */
  }

  .shell-quote figcaption {
    text-align: right;
    font-size: 0.8em;
    font-style: italic;
  }

  .shell-quote figcaption::before {
    content: '— ';
  }

  .shell-actions {
    display: flex;
    flex-direction: column;
    gap: calc(var(--shell-gap) / 2);
  }

  /* Two lines for either text: the layout stays still when it changes or wraps. */
  .shell-mode,
  .shell-saved-run {
    min-height: 2lh;
  }

  /* Red, set apart from the general information above. */
  .shell-saved-run {
    color: var(--color-red);
  }

  /* A link-like button inside the sentence. */
  .shell-saved-run__delete {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }

  .shell-modes {
    display: flex;
    gap: 8px;
  }

  /* A bottom-aligned row, ready for the hidden buttons. */
  .shell-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: center;
    gap: 8px;
    width: 100%;
    margin-top: auto;
    padding: 16px 0;
  }

  .shell-footer :global(button) {
    width: 120px;
  }

  /*
   * The app's breakpoints (`global.css`), mobile first: the variables above
   * fit the smallest screens (down to the app's 640 × 320 minimum), and each
   * breakpoint overrides some of them for taller screens.
   */

  /* Phones in landscape. */
  @media (min-height: 420px) {
    .shell-content {
      --shell-logo-width: 140px;
    }
  }

  /* Landscape laptops and small windows. */
  @media (min-height: 615px) and (min-width: 800px) {
    .shell-content {
      --shell-top-margin: 12px;
      --shell-main-width: 600px;
      --shell-gap: 24px;
      --shell-logo-width: 180px;
    }
  }

  /* The reference design; from here, the quote shows. */
  @media (min-height: 760px) and (min-width: 800px) {
    .shell-content {
      --shell-top-margin: 32px;
      --shell-gap: 16px;
      --shell-logo-width: 200px;
    }

    .shell-quote {
      display: block;
    }
  }

  /* Tall screens (1080p and up). */
  @media (min-height: 950px) and (min-width: 950px) {
    .shell-content {
      --shell-top-margin: 48px;
      --shell-main-width: 680px;
      --shell-gap: 20px;
      --shell-logo-width: 230px;
    }
  }

  /* Very large screens (1440p and up). */
  @media (min-height: 1300px) and (min-width: 1300px) {
    .shell-content {
      --shell-top-margin: 64px;
      --shell-main-width: 800px;
      --shell-gap: 24px;
      --shell-logo-width: 280px;
    }
  }
</style>
