<script lang="ts">
  import type { Snippet } from 'svelte'
  import sceneBackground from '../../assets/images/play-background.svg'
  import { runState } from '../../features/game/run-state.svelte'
  import Scene from '../../features/game/scene/Scene.svelte'
  import Hud from '../../features/game/ui/Hud.svelte'
  import KeyboardHints from '../../features/game/ui/KeyboardHints.svelte'
  import CanvasStage from './CanvasStage.svelte'

  let {
    isEntering = false,
    children,
  }: {
    isEntering?: boolean
    children?: Snippet
  } = $props()
</script>

<main class="play-screen">
  <!-- A finished run shows the whole scene again, and so does its replay. -->
  <CanvasStage isZoomable={!isEntering && runState.game?.status === 'active'}>
    <div class="play-scene">
      <div class:play-motion--entering={isEntering} class="play-motion">
        <div class="play-frame" style:background-image={`url("${sceneBackground}")`}>
          <!-- A new run (replay) remounts the scene: slots enter and the hand is dealt again. -->
          {#key runState.save?.id}
            {#if runState.ruleset && runState.game}
              <Scene game={runState.game} ruleset={runState.ruleset} />
            {/if}
          {/key}
        </div>
      </div>
    </div>
    {@render children?.()}
  </CanvasStage>
  {#if !isEntering}
    {#key runState.save?.id}
      {#if runState.game && runState.ruleset}
        <Hud game={runState.game} ruleset={runState.ruleset} />
      {/if}
    {/key}
    <KeyboardHints />
  {/if}
</main>

<style>
  .play-motion,
  .play-frame,
  .play-scene {
    position: absolute;
    width: 1120px;
    height: 720px;
  }

  .play-motion {
    inset: 0;
  }

  .play-scene {
    inset: 0;
    background-color: #f2c9a7;
  }

  .play-frame {
    inset: 0;
    background-repeat: no-repeat;
    background-size: 100% 100%;
    transform-origin: center;
  }

  .play-motion--entering {
    animation: play-translate var(--shell-to-play-duration) var(--shell-to-play-palace-easing) both;
  }

  .play-motion--entering .play-frame {
    animation: play-zoom calc(var(--shell-to-play-duration) - var(--shell-to-play-end-delay))
      var(--shell-to-play-easing) both;
  }

  /* A transform, not `top`: the compositor runs it, off the busy main thread. */
  @keyframes play-translate {
    from {
      translate: 0 var(--shell-to-play-initial-top);
    }

    to {
      translate: 0 0;
    }
  }

  @keyframes play-zoom {
    from {
      transform: scale(var(--shell-to-play-initial-scale));
    }

    to {
      transform: scale(1);
    }
  }
</style>
