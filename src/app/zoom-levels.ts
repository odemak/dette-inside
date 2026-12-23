import { CANVAS_SIZE, calculateCanvasLayout } from './canvas-layout'

/**
 * Zoom between two levels of the shell-to-play facade. A higher step makes
 * fewer, lighter levels, softer just before the next one takes over (up to
 * the step's magnification).
 */
export const ZOOM_LEVEL_STEP = 2

/** The shell-to-play zoom; keep `ShellToPlayTransition.svelte` in step. */
export const SHELL_ZOOM = { x: 560, y: 544, scale: 100 } as const

/** The largest canvas iOS Safari draws, in pixels. */
const maxBitmapArea = 4096 * 4096

/**
 * One bitmap of the facade: the part of the canvas still visible from its
 * zoom on, drawn sharp at that zoom. Every level has the pixel size of the
 * whole canvas at the screen's resolution.
 */
export type ZoomLevel = {
  zoom: number
  /** Its part of the canvas, in canvas units. */
  x: number
  y: number
  width: number
  height: number
  /** Its bitmap size, in device pixels. */
  pixelWidth: number
  pixelHeight: number
}

/**
 * Device pixels per canvas unit of the largest canvas this screen can show,
 * in either orientation: a window later made fullscreen stays sharp.
 */
export function maxCanvasResolution(
  screenWidth: number,
  screenHeight: number,
  pixelRatio: number,
): number {
  const scale = Math.max(
    calculateCanvasLayout(screenWidth, screenHeight).scale,
    calculateCanvasLayout(screenHeight, screenWidth).scale,
  )
  const largestResolution = Math.sqrt(maxBitmapArea / (CANVAS_SIZE.width * CANVAS_SIZE.height))
  return Math.min(scale * pixelRatio, largestResolution)
}

/**
 * The facade's levels, from the whole canvas to one step short of the zoom's
 * end. One more would be almost empty: by then the window, which is
 * transparent, fills the canvas.
 */
export function zoomLevels(resolution: number, step = ZOOM_LEVEL_STEP): ZoomLevel[] {
  const levels: ZoomLevel[] = []
  for (let zoom = 1; zoom * step < SHELL_ZOOM.scale; zoom *= step) {
    levels.push({
      zoom,
      x: SHELL_ZOOM.x * (1 - 1 / zoom),
      y: SHELL_ZOOM.y * (1 - 1 / zoom),
      width: CANVAS_SIZE.width / zoom,
      height: CANVAS_SIZE.height / zoom,
      pixelWidth: Math.round(CANVAS_SIZE.width * resolution),
      pixelHeight: Math.round(CANVAS_SIZE.height * resolution),
    })
  }
  return levels
}

/**
 * The zoom progress (0 to 1) from which a level shows: once the screen
 * needs as many pixels as it holds, so it is never shrunk on screen. The
 * level below is then magnified by the step at most. The whole facade
 * always shows, under the others (shrunk at first in a smaller window).
 */
export function levelAppearance(
  level: ZoomLevel,
  resolution: number,
  displayResolution: number,
): number {
  if (level.zoom === 1) return 0
  const zoom = (level.zoom * resolution) / displayResolution
  return Math.min(Math.max((zoom - 1) / (SHELL_ZOOM.scale - 1), 0), 1)
}
