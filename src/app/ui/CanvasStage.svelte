<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { zoomWithFingers } from '../scene-zoom'
  import { CANVAS_SIZE, calculateCanvasLayout } from '../canvas-layout'

  let {
    background,
    isZoomable = false,
    children,
  }: {
    background?: string
    /** Two fingers zoom into the scene; turning it off resets the zoom. */
    isZoomable?: boolean
    children: Snippet
  } = $props()

  let viewport = $state<HTMLDivElement>()
  let layout = $state(calculateCanvasLayout(0, 0))

  onMount(() => {
    if (!viewport) return

    const observer = new ResizeObserver(([entry]) => {
      layout = calculateCanvasLayout(entry.contentRect.width, entry.contentRect.height)
    })

    observer.observe(viewport)
    return () => observer.disconnect()
  })
</script>

<div class="canvas-viewport" class:canvas-viewport--zoomable={isZoomable} bind:this={viewport}>
  <div class="canvas-zoom" {@attach isZoomable && zoomWithFingers}>
    <div
      class="canvas-frame"
      style:left={`${layout.left}px`}
      style:top={`${layout.top}px`}
      style:width={`${layout.width}px`}
      style:height={`${layout.height}px`}
      style:background-image={background ? `url("${background}")` : 'none'}
    >
      <div
        class="virtual-canvas"
        style:width={`${CANVAS_SIZE.width}px`}
        style:height={`${CANVAS_SIZE.height}px`}
        style:transform={`scale(${layout.scale})`}
      >
        {@render children()}
      </div>
    </div>
  </div>
</div>

<style>
  .canvas-viewport {
    position: relative;
    width: 100%;
    height: 100%;
    /* Not `hidden`: focusing a slot out of view would scroll a zoomed scene. */
    overflow: clip;
  }

  /* Every finger move reaches `zoomWithFingers`. */
  .canvas-viewport--zoomable {
    touch-action: none;
  }

  .canvas-zoom {
    width: 100%;
    height: 100%;
    transform-origin: top left;
  }

  .canvas-frame {
    position: absolute;
    overflow: hidden;
    background-position: center;
    background-repeat: no-repeat;
    background-size: 100% 100%;
  }

  .virtual-canvas {
    transform-origin: top left;
  }
</style>
