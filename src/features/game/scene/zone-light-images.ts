import silhouettesSvg from '../../../assets/images/play-silhouettes.svg?raw'
import type { ZoneId } from '../engine'

const canvas = { width: 1120, height: 720 }
/** Calibrated: dim opacity, then outline widening and feathering in canvas px. */
const light = { darkness: 0.34, spread: 8, feather: 16 }

/** Outline path of each lit zone, read once from the silhouettes drawing. */
export const zoneSilhouettes = [
  ...silhouettesSvg.matchAll(/id="(\w+)-silhouette"\s+d="([^"]+)"/g),
].map(([, lit, path]) => ({ lit: lit as ZoneId, path }))

/**
 * One zone light as an SVG image: the room dimmed around the zone's outline,
 * widened and feathered.
 */
export function zoneLightSvg(path: string): string {
  const { width, height } = canvas
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <filter id="feather" filterUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">
          <feMorphology operator="dilate" radius="${light.spread}" />
          <feGaussianBlur stdDeviation="${light.feather / 2}" />
        </filter>
        <mask id="light" maskUnits="userSpaceOnUse">
          <rect width="${width}" height="${height}" fill="white" />
          <path d="${path}" fill="black" filter="url(#feather)" />
        </mask>
      </defs>
      <rect width="${width}" height="${height}" fill="rgb(40 18 8)" fill-opacity="${light.darkness}" mask="url(#light)" />
    </svg>`,
  )}`
}

let images: Map<ZoneId, HTMLCanvasElement> | null = null

/**
 * Draws the zone lights once, at loading: their filter costs hundreds of
 * milliseconds on a phone, too much to run live. One pixel per canvas unit
 * is enough for a feathered edge. Without them, the SVG is drawn live.
 */
export async function prepareZoneLightImages(): Promise<void> {
  try {
    const drawn = await Promise.all(
      zoneSilhouettes.map(async ({ lit, path }) => {
        const image = new Image()
        image.src = zoneLightSvg(path)
        await image.decode()
        const target = document.createElement('canvas')
        target.width = canvas.width
        target.height = canvas.height
        const context = target.getContext('2d')
        if (!context) throw new Error('No 2D canvas context')
        context.drawImage(image, 0, 0)
        // Reading one pixel makes the browser draw now, not at first display.
        context.getImageData(0, 0, 1, 1)
        return [lit, target] as const
      }),
    )
    images = new Map(drawn)
  } catch (error) {
    console.warn('Zone light images unavailable, the SVG is drawn live.', error)
  }
}

export function zoneLightImage(zone: ZoneId): HTMLCanvasElement | null {
  return images?.get(zone) ?? null
}
