import shellBackground from '../assets/images/shell-background.svg'
import { CANVAS_SIZE } from './canvas-layout'
import { maxCanvasResolution, zoomLevels, type ZoomLevel } from './zoom-levels'

export type ZoomBitmaps = {
  /** Device pixels per canvas unit of every level. */
  resolution: number
  levels: { level: ZoomLevel; canvas: HTMLCanvasElement }[]
}

let bitmaps: ZoomBitmaps | null = null

/**
 * Draws the facade's zoom levels once, at loading: the browser rasterizes
 * the SVG itself, so each level matches the SVG drawn on screen. Without
 * them (no canvas, not enough memory), the transition zooms the SVG.
 */
export async function prepareZoomBitmaps(): Promise<void> {
  try {
    const image = new Image()
    image.src = shellBackground
    await image.decode()

    const resolution = maxCanvasResolution(screen.width, screen.height, devicePixelRatio)
    const levels = zoomLevels(resolution).map((level) => {
      const canvas = document.createElement('canvas')
      canvas.width = level.pixelWidth
      canvas.height = level.pixelHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No 2D canvas context')

      const scale = level.pixelWidth / level.width
      context.setTransform(scale, 0, 0, scale, -level.x * scale, -level.y * scale)
      context.drawImage(image, 0, 0, CANVAS_SIZE.width, CANVAS_SIZE.height)
      // Reading one pixel makes the browser draw now, not at first display.
      context.getImageData(0, 0, 1, 1)
      return { level, canvas }
    })
    bitmaps = { resolution, levels }
  } catch (error) {
    console.warn('Shell zoom bitmaps unavailable, the SVG zooms instead.', error)
  }
}

export function zoomBitmaps(): ZoomBitmaps | null {
  return bitmaps
}
