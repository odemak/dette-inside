import type { Attachment } from 'svelte/attachments'

/** How far a pinch can zoom into the scene. */
const maxZoom = 2
/** A finger moving less than this, in pixels, is still a tap. */
const dragThreshold = 8
/** Time, in ms, for a released scene to lose about two thirds of its speed. */
const glideTime = 325

type Point = { x: number; y: number }
/** The scene drawn `scale` times larger, its top left corner at `x`, `y`. */
export type Zoom = Point & { scale: number }

const noZoom: Zoom = { scale: 1, x: 0, y: 0 }

/** Follows the fingers, from one point and spread to the next, never showing beyond the scene. */
export function moveZoom(
  zoom: Zoom,
  from: Point,
  to: Point,
  spread: number,
  view: { width: number; height: number },
): Zoom {
  const scale = clamp(zoom.scale * spread, 1, maxZoom)
  const ratio = scale / zoom.scale
  return {
    scale,
    x: clamp(to.x - (from.x - zoom.x) * ratio, view.width * (1 - scale), 0),
    y: clamp(to.y - (from.y - zoom.y) * ratio, view.height * (1 - scale), 0),
  }
}

/**
 * Pinch to zoom and drag to move, for touch screens, on the attached layer
 * only: the browser's own pinch, which would also zoom the HUD and the menus,
 * is off (`touch-action`, `global.css`). The layer's parent is the window it
 * is seen through. Detaching resets the zoom.
 */
export const zoomWithFingers: Attachment<HTMLElement> = (layer) => {
  const view = layer.parentElement
  if (!view) return

  const fingers = new Map<number, Point>()
  let zoom = noZoom
  /** The fingers have pinched or dragged: their release is not a tap. */
  let isGesture = false
  let velocity: Point = { x: 0, y: 0 }
  let lastMoveAt = 0
  let glideFrame = 0

  const show = (next: Zoom) => {
    zoom = next
    layer.style.transform =
      zoom.scale === 1 ? '' : `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`
  }

  const move = (from: Point, to: Point, spread = 1) =>
    show(moveZoom(zoom, from, to, spread, { width: view.clientWidth, height: view.clientHeight }))

  const glide = (previous: number) => {
    glideFrame = requestAnimationFrame((now) => {
      const elapsed = now - previous
      move({ x: 0, y: 0 }, { x: velocity.x * elapsed, y: velocity.y * elapsed })
      const loss = Math.exp(-elapsed / glideTime)
      velocity = { x: velocity.x * loss, y: velocity.y * loss }
      if (Math.hypot(velocity.x, velocity.y) > 0.02) glide(now)
    })
  }

  const point = (event: PointerEvent): Point => {
    const { left, top } = view.getBoundingClientRect()
    return { x: event.clientX - left, y: event.clientY - top }
  }

  const onPointerDown = (event: PointerEvent) => {
    cancelAnimationFrame(glideFrame)
    if (fingers.size === 0) isGesture = false
    if (event.pointerType !== 'touch' || fingers.size === 2) return
    fingers.set(event.pointerId, point(event))
    velocity = { x: 0, y: 0 }
    if (fingers.size < 2) return
    isGesture = true
    // Stretches the drawn scene during the pinch; it is redrawn sharp at the end.
    layer.style.willChange = 'transform'
  }

  const onPointerMove = (event: PointerEvent) => {
    const from = fingers.get(event.pointerId)
    if (!from) return
    const to = point(event)

    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1]
    if (other) {
      const spread = distance(to, other) / Math.max(1, distance(from, other))
      move(middle(from, other), middle(to, other), spread)
    } else {
      if (zoom.scale === 1 || (!isGesture && distance(from, to) < dragThreshold)) return
      isGesture = true
      move(from, to)
      const elapsed = Math.max(1, event.timeStamp - lastMoveAt)
      velocity = { x: (to.x - from.x) / elapsed, y: (to.y - from.y) / elapsed }
    }
    lastMoveAt = event.timeStamp
    fingers.set(event.pointerId, to)
  }

  const onPointerEnd = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return
    layer.style.willChange = ''
    const isMoving = event.timeStamp - lastMoveAt < 50
    if (fingers.size === 0 && isGesture && isMoving) glide(performance.now())
  }

  /** The click that ends a gesture presses nothing; a key's click (no `detail`) always does. */
  const onClick = (event: MouseEvent) => {
    if (isGesture && event.detail > 0) event.stopPropagation()
  }

  const onResize = () => move(zoom, zoom)

  view.addEventListener('pointerdown', onPointerDown)
  view.addEventListener('click', onClick, true)
  // On `window`: a card can leave the page under the finger.
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerEnd)
  window.addEventListener('pointercancel', onPointerEnd)
  window.addEventListener('resize', onResize)

  return () => {
    cancelAnimationFrame(glideFrame)
    view.removeEventListener('pointerdown', onPointerDown)
    view.removeEventListener('click', onClick, true)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerEnd)
    window.removeEventListener('pointercancel', onPointerEnd)
    window.removeEventListener('resize', onResize)
    layer.style.willChange = ''
    show(noZoom)
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function middle(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum)
}
