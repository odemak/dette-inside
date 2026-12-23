<script lang="ts">
  import { fly } from 'svelte/transition'
  import closeIcon from '../../../assets/icons/close.svg'
  import Button from '../../../shared/ui/Button.svelte'
  import { settingsState } from '../../settings/settings-state.svelte'
  import { advice } from '../advisor'
  import { selectedDebtId } from '../director'
  import type { Game, Ruleset } from '../engine'
  import { isInputBlocked } from '../play-actions'

  /** The "Conseiller" under the HUD's panel: a short hint when one of the advisor's rules applies. */
  let { game, ruleset }: { game: Game; ruleset: Ruleset } = $props()

  let lastActivity = $state(Date.now())
  let now = $state(Date.now())
  /** A modal dialog (tutorial, help, menu…) pauses the advisor: reading it is not idling. */
  let isDialogOpen = $state(false)
  /** Closing an advice silences them all until the next turn. */
  let closedTurn = $state<number | null>(null)

  function markActivity() {
    lastActivity = Date.now()
  }

  // A clock for the idle time; timers are a side effect outside Svelte.
  $effect(() => {
    const tick = () => {
      now = Date.now()
      isDialogOpen = document.querySelector('[aria-modal="true"]') !== null
      if (isDialogOpen) markActivity()
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  })

  // A new game state (any accepted command) or a presentation counts as activity.
  $effect(() => {
    void game
    void isInputBlocked()
    markActivity()
  })

  /** The advice on screen, which stays while it applies (`advice`); not state, only a memory. */
  let shownAdvice: string | null = null

  const message = $derived.by(() => {
    if (isDialogOpen || !settingsState.showAdvice || closedTurn === game.turn) {
      return (shownAdvice = null)
    }
    const context = {
      game,
      ruleset,
      idleSeconds: Math.max(0, (now - lastActivity) / 1000),
      isCardSelected: selectedDebtId() !== null,
    }
    return (shownAdvice = advice(context, shownAdvice))
  })
</script>

<svelte:window onpointerdown={markActivity} onkeydown={markActivity} />

<!-- Comes out from behind the HUD's panel, and goes back there. -->
<div class="advisor">
  {#if message}
    <div class="advisor__card" transition:fly={{ y: '-100%', opacity: 1, duration: 300 }}>
      <p role="status">{message}</p>
      <div class="advisor__close">
        <Button
          label="Fermer le conseil"
          icon={closeIcon}
          size="small"
          color="secondary"
          onclick={() => (closedTurn = game.turn)}
        />
      </div>
    </div>
  {/if}
</div>

<style>
  /*
   * As wide as the panel, and tucked under its rounded corners. Clipped at the
   * top only: the card slides behind the panel, its button hangs over the side.
   */
  .advisor {
    --advisor-tuck: 16px;

    position: absolute;
    top: calc(100% - var(--advisor-tuck));
    left: 0;
    width: 100%;
    clip-path: inset(0 -32px -32px 0);
  }

  .advisor__card {
    padding: calc(var(--advisor-tuck) + 0.75em) 1em 0.75em;
    border-radius: var(--hud-radius);
    background: white;
    color: var(--color-blue);
  }

  .advisor p {
    margin: 0;
    line-height: 1.2;
    text-align: center;
    text-wrap: balance;
  }

  /* Astride the card's corner, so the text keeps the full width. */
  .advisor__close {
    position: absolute;
    top: calc(var(--advisor-tuck) + 4px);
    right: 0;
    transform: translateX(50%);
  }
</style>
