<script lang="ts">
  /**
   * The fire burning in the fireplace, just in front of the background, under
   * its grate and hearth overlay: a looping film drawn at loading
   * (`fireplace-film.ts`).
   */
  import type { Attachment } from 'svelte/attachments'
  import fireOverlay from '../../../assets/images/fire-overlay.svg'
  import { fireplaceFilm, fireplaceFrameTime } from './fireplace-film'

  /** Otherwise (the `reduceEffects` setting), the film stays on its first frame. */
  let { isAnimated }: { isAnimated: boolean } = $props()

  const film = fireplaceFilm()

  function showFilm(
    frames: HTMLCanvasElement[],
    isPlaying: boolean,
  ): Attachment<HTMLCanvasElement> {
    return (screen) => {
      const context = screen.getContext('2d')
      screen.width = frames[0].width
      screen.height = frames[0].height
      const showFrame = (index: number) => {
        context?.clearRect(0, 0, screen.width, screen.height)
        context?.drawImage(frames[index], 0, 0)
      }
      let shown = 0
      showFrame(shown)
      if (!isPlaying || matchMedia('(prefers-reduced-motion: reduce)').matches) return

      const start = performance.now()
      let request = requestAnimationFrame(function play(now) {
        // Rounded: a screen refreshing a little early or late keeps its next frame.
        const index = Math.max(0, Math.round((now - start) / fireplaceFrameTime)) % frames.length
        if (index !== shown) showFrame((shown = index))
        request = requestAnimationFrame(play)
      })
      return () => cancelAnimationFrame(request)
    }
  }
</script>

{#if film}
  <canvas class="fireplace" aria-hidden="true" {@attach showFilm(film, isAnimated)}></canvas>
{/if}
<!-- The grate and hearth, drawn over the fire. -->
<img class="fireplace-overlay" src={fireOverlay} alt="" />

<style>
  /* Centred on the hearth, its base just behind the grate. */
  .fireplace {
    --fireplace-x: 560px;
    --fireplace-floor-y: 470px;

    position: absolute;
    top: calc(var(--fireplace-floor-y) - 170px);
    left: calc(var(--fireplace-x) - 100px);
    width: 200px;
    height: 170px;
    pointer-events: none;
    z-index: var(--layer-fireplace);
  }

  /* Horizontally centred on the scene (560 px), its top edge at y = 284. */
  .fireplace-overlay {
    position: absolute;
    top: 284px;
    left: calc(560px - 294px / 2);
    z-index: var(--layer-fireplace);
    width: 294px;
    height: 198px;
    pointer-events: none;
  }
</style>
