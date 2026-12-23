<script lang="ts">
  import type { Game } from '../../features/game/engine'
  import { formatInteger, plural } from '../../platform/i18n/i18n'
  import Button from '../../shared/ui/Button.svelte'
  import { leavePlay, replayPlay } from '../app-actions'
  import { onMount } from 'svelte'
  import { playGameSound } from '../../features/game/audio/game-sounds'

  let { game }: { game: Game } = $props()

  const locale = 'fr'

  const endings = {
    blocked: {
      title: 'Destitution',
      baseline:
        "Vous n'aviez plus aucune marge de manœuvre : alors que la dette vous étouffait, le peuple a organisé un référendum révocatoire et a voté votre destitution à 99,9 %. Désolé !",
    },
    'turn-limit': { title: 'Mandat terminé !', baseline: null },
  }

  const ending = $derived(endings[game.endReason ?? 'blocked'])

  const results = $derived([
    {
      label: 'Dette résorbée :',
      value: formatInteger(game.score, locale),
      unit: `${plural(game.score, 'Md', 'Mds')} €`,
    },
    {
      label: 'Durée du mandat :',
      value: formatInteger(game.turn, locale),
      unit: plural(game.turn, 'tour', 'tours'),
    },
  ])

  /** The ending's sounds play in full, or fade out once the player leaves the menu. */
  onMount(() => {
    const fadeOuts = [
      playGameSound(game.endReason === 'turn-limit' ? 'victory' : 'defeat'),
      playGameSound('ending-band'),
    ]
    return () => fadeOuts.forEach((fadeOut) => fadeOut?.(1500))
  })

  /**
   * Focuses the replay button so the default action is one key press away.
   * `preventScroll`: the button is still sliding in off-screen, and scrolling
   * it into view would jolt the entrance.
   */
  function focusFirstButton(menu: HTMLElement) {
    menu.querySelector('button')?.focus({ preventScroll: true })
  }
</script>

<div class="game-over-backdrop">
  <div class="game-over-stage">
    <div class="game-over-band"></div>
    <div
      class="game-over"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      {@attach focusFirstButton}
    >
      <h2 id="game-over-title" class="game-over__title">{ending.title}</h2>
      {#if ending.baseline}
        <p class="game-over__baseline">{ending.baseline}</p>
      {/if}

      <dl class="game-over__results">
        {#each results as { label, value, unit } (label)}
          <div class="game-over__result">
            <dt class="game-over__label">{label}</dt>
            <dd class="game-over__value">{value}</dd>
            <dd class="game-over__unit">{unit}</dd>
          </div>
        {/each}
      </dl>

      <div class="game-over__actions">
        <Button label="Rejouer" size="large" color="secondary" onclick={replayPlay} />
        <Button label="Retour à l'accueil" size="large" onclick={leavePlay} />
      </div>
    </div>
  </div>
</div>

<style>
  /*
   * Entrance, once the last events are presented: the backdrop fades in, then
   * the band slides in from the left while the content slides in from the right.
   */
  .game-over-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    display: grid;
    align-items: center;
    overflow: hidden;
    background: rgb(0 0 0 / 60%);
    animation: game-over-fade 400ms ease-out 600ms both;
  }

  /* Band and content share one grid cell: the band fills the width and hugs the content's height. */
  .game-over-stage {
    display: grid;
  }

  .game-over-band,
  .game-over {
    grid-area: 1 / 1;
    animation: 500ms cubic-bezier(0.22, 0.61, 0.36, 1) 1000ms both;
  }

  .game-over-band {
    background: rgb(0 0 0 / 50%);
    animation-name: game-over-from-left;
  }

  .game-over {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    justify-self: center;
    box-sizing: border-box;
    width: min(100%, 512px);
    padding: 32px 16px;
    color: var(--color-white);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    text-align: center;
    animation-name: game-over-from-right;
  }

  /* Phones with the browser's bars: everything still fits. */
  @media (max-height: 359px) {
    .game-over {
      gap: 16px;
      padding-block: 16px;
    }
  }

  @keyframes game-over-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes game-over-from-left {
    from {
      translate: -100% 0;
    }
  }

  @keyframes game-over-from-right {
    from {
      opacity: 0;
      translate: 100vw 0;
    }
  }

  .game-over__title,
  .game-over__baseline {
    margin: 0;
  }

  .game-over__title {
    font-size: calc(1.5 * var(--font-size-title));
    line-height: 1;
    text-transform: uppercase;
    text-shadow: -3px -3px 0 var(--color-blue);
  }

  /* Two centred columns in the HUD's type; widths follow the labels. */
  .game-over__results {
    display: flex;
    gap: 32px;
    margin: 0;
    text-transform: uppercase;
  }

  .game-over__result {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 8em;
  }

  .game-over__label,
  .game-over__value,
  .game-over__unit {
    margin: 0;
  }

  .game-over__label {
    line-height: 1;
  }

  .game-over__value {
    font-family: var(--font-numbers);
    font-size: var(--font-size-title);
    font-weight: 700;
    line-height: 1.125;
    text-shadow: -2px -2px 0 var(--color-red);
  }

  .game-over__unit {
    color: var(--color-red);
  }

  .game-over__actions {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: min(100%, 320px);
  }
</style>
