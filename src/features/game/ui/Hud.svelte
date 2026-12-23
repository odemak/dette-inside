<script lang="ts">
  import logo from '../../../assets/images/logo-dette-inside-text-only.svg'
  import { formatInteger, plural } from '../../../platform/i18n/i18n'
  import Button from '../../../shared/ui/Button.svelte'
  import { directorState } from '../director-state.svelte'
  import { canEndTurn, type Game, type Ruleset } from '../engine'
  import { isInputBlocked, requestTurnEnd } from '../play-actions'
  import AdvisorModule from './AdvisorModule.svelte'
  import ScoreModule from './ScoreModule.svelte'

  /**
   * Game interface fixed to the viewport, outside the scene canvas: a left
   * column on wide screens, a centred top row on the others. Only these two
   * shapes: no other breakpoint.
   */
  let { game, ruleset }: { game: Game; ruleset: Ruleset } = $props()

  // Until i18n lands, the interface is French.
  const locale = 'fr'
</script>

<img class="hud-logo" src={logo} alt="Dette Inside" />

<aside class="hud" aria-label="Informations de partie" data-input-blocked={isInputBlocked()}>
  <div class="hud__panel">
    <div class="hud__cell" data-hud="score">
      <ScoreModule
        label="Dette résorbée :"
        value={formatInteger(directorState.displayedScore ?? game.score, locale)}
        unit={` ${plural(directorState.displayedScore ?? game.score, 'Md', 'Mds')} €`}
      />
    </div>
    <div class="hud__cell" data-hud="turns">
      <ScoreModule
        label="Durée du mandat :"
        value={game.mode === 'express'
          ? `${formatInteger(game.turn, locale)}/${formatInteger(ruleset.modes.express.turns, locale)}`
          : formatInteger(game.turn, locale)}
        unit={` ${plural(game.mode === 'express' ? ruleset.modes.express.turns : game.turn, 'tour', 'tours')}`}
      />
    </div>
    <div class="hud__cell hud__cell--action">
      <Button
        label="Fin du tour"
        onclick={requestTurnEnd}
        disabled={isInputBlocked() || !canEndTurn(game, ruleset)}
      />
    </div>
  </div>
  <AdvisorModule {game} {ruleset} />
</aside>

<style>
  /*
   * Sized in `em` of its labels, so it follows the app's breakpoints
   * (`global.css`), never the scene's scale.
   *
   * The HUD mounts at the end of the shell-to-play transition and slides in
   * once the slots have nearly finished entering: from the top as a row, from
   * the left as a column. `translate` leaves `transform` free; the direction
   * is a variable so a layout change does not replay it.
   */
  .hud,
  .hud-logo {
    --hud-enter-from: 0 calc(-100% - 16px);

    position: fixed;
    z-index: 1;
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    animation: hud-enter 500ms cubic-bezier(0.22, 0.61, 0.36, 1) 300ms both;
  }

  @keyframes hud-enter {
    from {
      translate: var(--hud-enter-from);
    }
  }

  .hud-logo {
    top: 0.5em;
    left: 1em;
    width: 8em;
    height: 5em;
  }

  .hud {
    --score-value-line-height: 1;
    --hud-gap: 1em;

    --hud-radius: 0 0 16px 16px;

    top: 0;
    left: 50%;
    transform: translateX(-50%);
  }

  /* Above the advisor, which slides out from behind it. */
  .hud__panel {
    position: relative;
    z-index: 1;
    display: flex;
    gap: var(--hud-gap);
    align-items: center;
    box-sizing: border-box;
    padding: 0.35em;
    border-radius: var(--hud-radius);
    background: var(--color-blue);
    color: var(--color-white);
    box-shadow: -2px -2px 0 var(--color-white);
  }

  .hud__cell {
    width: 8em;
  }

  .hud__cell--action {
    width: 6em;
  }

  /* From this ratio, the column fits beside the scene's target zone (but on small windows). */
  @media (min-aspect-ratio: 16/10) {
    .hud,
    .hud-logo {
      --hud-enter-from: calc(-100% - 16px) 0;
    }

    /* Below the logo; its width follows the room beside the scene's target zone. */
    .hud {
      --score-value-line-height: 1.125;
      --hud-radius: 0 16px 16px 0;

      top: 6em;
      left: 0;
      width: max(10em, 14%);
      transform: none;
    }

    .hud__panel {
      flex-direction: column;
      align-items: stretch;
      padding: var(--hud-gap) 1em;
    }

    .hud__cell {
      width: auto;
    }
  }

  /* Phones with the browser's bars: the longest advice still fits. */
  @media (max-height: 359px) {
    .hud {
      --hud-gap: 0.5em;
    }
  }
</style>
