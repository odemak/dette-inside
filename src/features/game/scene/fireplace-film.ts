/** The fire's size in canvas units, and its sharpness in pixels per unit. */
const size = { width: 200, height: 170, resolution: 2 }

/** Every particle and cutout loops in this time, so the whole fire does too. */
const loop = 1200
const frameCount = 72
/** Time a frame stays on screen: 60 frames per second. */
export const fireplaceFrameTime = loop / frameCount

/** Calibrated, like every value below. */
const easing = 'cubic-bezier(0.5, 0.07, 0.64, 1)'
const rise = 175
const radius = 35

/** Circles as [x, y, head start in the loop (ms)]. */
type Circle = readonly [x: number, y: number, headStart: number]

/** They rise, shrink and turn from orange to yellow. */
const particles: Circle[] = [
  [65, 180, 2400],
  [73, 193, 2260],
  [114, 186, 2120],
  [89, 201, 1980],
  [129, 183, 1840],
  [101, 196, 1700],
  [78, 188, 1560],
  [122, 203, 1420],
  [96, 184, 1280],
  [134, 198, 1140],
  [68, 190, 1000],
  [108, 202, 860],
  [83, 182, 720],
  [126, 194, 580],
  [94, 200, 440],
  [116, 187, 300],
]

/** They rise, grow and drift inwards, eroding the flame from both sides. */
const leftCutouts: Circle[] = [
  [38, 194, 1900],
  [53, 182, 1400],
  [45, 200, 900],
  [57, 188, 400],
]
const rightCutouts: Circle[] = [
  [158, 194, 1900],
  [173, 182, 1400],
  [165, 200, 900],
  [177, 188, 400],
]

let film: HTMLCanvasElement[] | null = null

/**
 * Draws one loop of the fire, frame by frame, at loading: redrawing it live
 * costs far more than showing ready images. Without the film, no fire burns.
 */
export async function prepareFireplaceFilm(): Promise<void> {
  try {
    film = await Promise.all(
      Array.from({ length: frameCount }, async (_, index) => {
        const image = new Image()
        image.src = `data:image/svg+xml,${encodeURIComponent(frameSvg(index * fireplaceFrameTime))}`
        await image.decode()
        const frame = document.createElement('canvas')
        frame.width = size.width * size.resolution
        frame.height = size.height * size.resolution
        const context = frame.getContext('2d')
        if (!context) throw new Error('No 2D canvas context')
        context.drawImage(image, 0, 0, frame.width, frame.height)
        // Reading one pixel makes the browser draw now, not at first display.
        context.getImageData(0, 0, 1, 1)
        return frame
      }),
    )
  } catch (error) {
    console.warn('Fireplace film unavailable, no fire burns.', error)
  }
}

export function fireplaceFilm(): HTMLCanvasElement[] | null {
  return film
}

/**
 * The fire at one time of its loop: a "gooey" flame (blurred, then sharpened,
 * so close circles merge) eroded by the cutouts, its tips fading into a circle.
 */
function frameSvg(time: number): string {
  const { width, height } = size
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * size.resolution}" height="${height * size.resolution}" viewBox="0 0 ${width} ${height}">
    <defs>
      <filter id="goo" filterUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="260">
        <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
        <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7" result="goo" />
        <feBlend in="SourceGraphic" in2="goo" />
      </filter>
      <mask id="cutouts" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="240">
        <rect width="200" height="240" fill="white" />
        ${leftCutouts.map((circle) => cutoutSvg(circle, 50, time)).join('')}
        ${rightCutouts.map((circle) => cutoutSvg(circle, -50, time)).join('')}
      </mask>
      <clipPath id="frame"><circle cx="100" cy="100" r="100" /></clipPath>
    </defs>
    <g clip-path="url(#frame)">
      <g mask="url(#cutouts)">
        <g filter="url(#goo)">
          <rect x="50" y="170" width="100" height="30" rx="15" fill="rgb(255 152 0)" />
          ${particles.map((circle) => particleSvg(circle, time)).join('')}
        </g>
      </g>
    </g>
  </svg>`
}

function particleSvg([x, y, headStart]: Circle, time: number): string {
  const progress = easedProgress(time + headStart)
  const fill = `rgb(255 ${152 + 41 * progress} ${7 * progress})`
  return `<circle cx="${x}" cy="${y - rise * progress}" r="${radius * (1 - progress)}" fill="${fill}" />`
}

function cutoutSvg([x, y, headStart]: Circle, drift: number, time: number): string {
  const progress = easedProgress(time + headStart)
  return `<circle cx="${x + drift * progress}" cy="${y - rise * progress}" r="${radius * (0.3 + 0.7 * progress)}" fill="black" />`
}

/** Asks the browser for the eased progress of a loop, as a CSS animation would. */
function easedProgress(time: number): number {
  const animation = new Animation(new KeyframeEffect(null, null, { duration: loop, easing }))
  animation.currentTime = time % loop
  return animation.effect?.getComputedTiming().progress ?? 0
}
