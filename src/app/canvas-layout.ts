export const CANVAS_SIZE = { width: 1120, height: 720 } as const
export const TARGET_ZONE = { x: 200, y: 80, width: 720, height: 640 } as const
/** Keep `--app-max-ratio` (`global.css`), its canvas width over its height, in step. */
export const SAFE_ZONE = { x: 200, y: 128, width: 720, height: 512 } as const

export type CanvasLayout = {
  scale: number
  width: number
  height: number
  left: number
  top: number
}

/** Fits the ideal target first, then spends only its vertical reserve on wide screens. */
export function calculateCanvasLayout(viewportWidth: number, viewportHeight: number): CanvasLayout {
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return { scale: 1, width: CANVAS_SIZE.width, height: CANVAS_SIZE.height, left: 0, top: 0 }
  }

  const targetScale = Math.min(
    viewportWidth / TARGET_ZONE.width,
    viewportHeight / TARGET_ZONE.height,
  )
  const widthCoverScale = viewportWidth / CANVAS_SIZE.width
  const safeLimitScale = viewportHeight / SAFE_ZONE.height
  const scale = Math.min(Math.max(targetScale, widthCoverScale), safeLimitScale)
  const targetHeightScale = viewportHeight / TARGET_ZONE.height
  const safeCropProgress = clamp(
    (scale - targetHeightScale) / (safeLimitScale - targetHeightScale),
    0,
    1,
  )
  const virtualTop = TARGET_ZONE.y + (SAFE_ZONE.y - TARGET_ZONE.y) * safeCropProgress

  return {
    scale,
    width: CANVAS_SIZE.width * scale,
    height: CANVAS_SIZE.height * scale,
    left: (viewportWidth - CANVAS_SIZE.width * scale) / 2,
    top: safeCropProgress === 0 ? viewportHeight - CANVAS_SIZE.height * scale : -virtualTop * scale,
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum)
}
