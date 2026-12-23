<script lang="ts">
  import shellBackground from '../../assets/images/shell-background.svg'
  import shellWindowLeft from '../../assets/images/shell-background-window-left.svg'
  import shellWindowRight from '../../assets/images/shell-background-window-right.svg'
  import type { Attachment } from 'svelte/attachments'
  import { calculateCanvasLayout } from '../canvas-layout'
  import { zoomBitmaps, type ZoomBitmaps } from '../zoom-bitmaps'
  import { levelAppearance, type ZoomLevel } from '../zoom-levels'

  let {
    oncomplete = () => undefined,
    isStatic = false,
  }: {
    oncomplete?: () => void
    isStatic?: boolean
  } = $props()

  const bitmaps = $derived(isStatic ? null : zoomBitmaps())

  /**
   * Stacks the facade's levels, each shown from the zoom where it is sharp
   * (`zoom-levels.ts`). Its opacity step runs on the zoom's own duration and
   * easing, so a keyframe offset is a zoom progress. The screen's resolution
   * comes from the canvas fitted in the play screen's viewport.
   */
  function stackLevels({ resolution, levels }: ZoomBitmaps): Attachment<HTMLElement> {
    return (stack) => {
      // From the running zoom, not the CSS variable: the build rewrites `2800ms` as `2.8s`.
      const zoom = stack.getAnimations()[0]
      const timing = {
        duration: zoom?.effect?.getComputedTiming().duration ?? 0,
        easing: getComputedStyle(stack).getPropertyValue('--shell-to-play-palace-easing'),
        fill: 'both' as const,
      }
      const viewport = stack.closest('.canvas-viewport') ?? stack
      const canvasScale = calculateCanvasLayout(viewport.clientWidth, viewport.clientHeight).scale
      const displayResolution = canvasScale * devicePixelRatio

      // Laid out at its pixel size, then scaled down into place: Safari draws
      // a layer at its layout size, whatever the transforms around it.
      const place = (layer: HTMLElement, level: ZoomLevel) => {
        const width = level.pixelWidth / devicePixelRatio
        const height = level.pixelHeight / devicePixelRatio
        layer.style.width = `${width}px`
        layer.style.height = `${height}px`
        layer.style.transform = `translate(${level.x}px, ${level.y}px) scale(${level.width / width}, ${level.height / height})`
      }
      const svg = stack.querySelector('img')
      if (svg) place(svg, levels[0].level)
      for (const { level, canvas } of levels) {
        canvas.className = 'shell-level'
        place(canvas, level)
        stack.append(canvas)
      }

      // The SVG, then the levels. Each leaves once the second one above it
      // shows: its magnified edges would blur past the sharp ones.
      const appearances = [
        0,
        ...levels.map(({ level }) => levelAppearance(level, resolution, displayResolution)),
      ]
      const animations = [...stack.children].map((layer, index) => {
        const shown = appearances[index]
        const hidden = appearances[index + 2]
        // From the start, a step at 0 would leave Safari a first frame without facade.
        const entrance =
          shown === 0
            ? [{ opacity: 1 }]
            : [{ opacity: 0 }, { opacity: 0, offset: shown }, { opacity: 1, offset: shown }]
        const exit = [
          { opacity: 1, offset: hidden },
          { opacity: 0, offset: hidden },
          { opacity: 0 },
        ]
        return layer.animate(hidden === undefined ? entrance : [...entrance, ...exit], timing)
      })

      return () => {
        for (const animation of animations) animation.cancel()
        for (const { canvas } of levels) canvas.remove()
      }
    }
  }

  /** Ignores animation events bubbled from the shutter layers. */
  function completeTransition(event: AnimationEvent) {
    if (event.target === event.currentTarget) oncomplete()
  }
</script>

<div class="scene-transition" class:scene-transition--static={isStatic}>
  <div class="shell-frame">
    <div class="window-shutters" onanimationend={completeTransition}>
      <div class="window-shutter window-shutter--left">
        <div class="window-shutter-background"></div>
        <div
          class="window-shutter-image"
          style:background-image={`url("${shellWindowLeft}")`}
        ></div>
      </div>
      <div class="window-shutter window-shutter--right">
        <div class="window-shutter-background"></div>
        <div
          class="window-shutter-image"
          style:background-image={`url("${shellWindowRight}")`}
        ></div>
      </div>
    </div>
    <!-- The facade stays above the shutters and masks their edges. -->
    {#if bitmaps}
      <div class="shell-levels" {@attach stackLevels(bitmaps)}>
        <!-- Shows until the browser has the first levels ready. -->
        <img class="shell-level" src={shellBackground} alt="" />
      </div>
    {:else}
      <img class="shell-background" src={shellBackground} alt="" />
    {/if}
  </div>
</div>

<style>
  .scene-transition {
    --shutter-duration: 1800ms;
    --shutter-easing: cubic-bezier(0.65, 0, 0.35, 1);
    --shutter-perspective: 40px;
    --shutter-background-opacity-in: 0.8;
    --shutter-background-opacity-out: 0;

    position: absolute;
    inset: 0;
  }

  /*
   * The still shell keeps no animation or 3D: Safari would give it layers drawn
   * at the canvas's own size, then stretched to the screen, facade included.
   */
  .scene-transition--static .shell-background,
  .scene-transition--static .window-shutters,
  .scene-transition--static .window-shutter,
  .scene-transition--static .window-shutter-background {
    animation: none;
  }

  .scene-transition--static .window-shutters {
    perspective: none;
  }

  .scene-transition--static .window-shutter {
    backface-visibility: visible;
  }

  .scene-transition--static .window-shutter-background {
    opacity: var(--shutter-background-opacity-in);
  }

  .shell-frame {
    position: absolute;
    width: 1120px;
    height: 720px;
    inset: 0;
    z-index: 1;
  }

  .window-shutters {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 1120px;
    height: 720px;
    perspective: var(--shutter-perspective);
    perspective-origin: 560px 544px;
    transform-origin: 560px 544px;
    animation: shell-zoom var(--shell-to-play-duration) var(--shell-to-play-palace-easing) both;
  }

  .window-shutter-image {
    background-repeat: no-repeat;
    background-size: 100% 100%;
  }

  /*
   * The shell's still facade is the SVG. Zoomed, it is the bitmap levels
   * drawn at loading (`zoom-bitmaps.ts`), or the SVG if they are missing,
   * blurred by the zoom.
   */
  .shell-background,
  .shell-levels {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    display: block;
    width: 1120px;
    height: 720px;
    transform-origin: 560px 544px;
    animation: shell-zoom var(--shell-to-play-duration) var(--shell-to-play-palace-easing) both;
  }

  .shell-levels :global(.shell-level) {
    position: absolute;
    top: 0;
    left: 0;
    display: block;
    transform-origin: 0 0;
  }

  /*
   * A 10 × 40 shutter, laid out 16 times larger then scaled back around its
   * hinge: Safari draws a layer at its layout size, then stretches it.
   */
  .window-shutter {
    position: absolute;
    z-index: 0;
    top: 224px;
    width: 160px;
    height: 640px;
    transform: scale(calc(1 / 16));
    backface-visibility: hidden;
    animation: open-window-shutter var(--shutter-duration) var(--shutter-easing) both;
  }

  .window-shutter--left {
    left: 550px;
    --shutter-open-angle: -90deg;
    transform-origin: left center;
  }

  .window-shutter--right {
    left: 410px;
    --shutter-open-angle: 90deg;
    transform-origin: right center;
  }

  .window-shutter-background,
  .window-shutter-image {
    position: absolute;
    inset: 0;
  }

  .window-shutter-background {
    background-color: #506578;
    animation: fade-window-shutter-background var(--shutter-duration) var(--shutter-easing) both;
  }

  @keyframes shell-zoom {
    to {
      transform: scale(100);
    }
  }

  @keyframes open-window-shutter {
    from {
      transform: scale3d(calc(1 / 16), calc(1 / 16), calc(1 / 16)) rotateY(0deg);
    }

    to {
      transform: scale3d(calc(1 / 16), calc(1 / 16), calc(1 / 16))
        rotateY(var(--shutter-open-angle));
    }
  }

  @keyframes fade-window-shutter-background {
    from {
      opacity: var(--shutter-background-opacity-in);
    }

    to {
      opacity: var(--shutter-background-opacity-out);
    }
  }
</style>
