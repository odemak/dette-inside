import { groupAnimations, type Motion } from './motion'
import { all } from './sequence'

const particleTiming = {
  count: 5,
  duration: 600,
  gap: 50,
  size: 12,
  spread: 12,
  arc: 80,
  samples: 16,
}

/**
 * Small particles fly from a departing card to a point of the score. They live in a
 * fixed layer above everything, in viewport coordinates, and remove
 * themselves when they land or are cancelled.
 */
export function scoreParticles(from: DOMRect, to: { x: number; y: number }): Motion {
  const start = centre(from)
  const end = to

  return all(
    Array.from({ length: particleTiming.count }, (_, index) => {
      const particle = document.createElement('span')
      Object.assign(particle.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        zIndex: '20',
        width: `${particleTiming.size}px`,
        height: `${particleTiming.size}px`,
        borderRadius: '50%',
        background: 'var(--color-red)',
        boxShadow: '-1px -1px 0 var(--color-white)',
        pointerEvents: 'none',
      })
      document.body.append(particle)

      const offset = () => (Math.random() - 0.5) * 2 * particleTiming.spread
      const origin = { x: start.x + offset(), y: start.y + offset() }
      const middle = {
        x: (origin.x + end.x) / 2 + offset(),
        y: Math.min(origin.y, end.y) - particleTiming.arc,
      }
      // Sampled along a quadratic curve passing through `middle` halfway, so
      // the flight is a smooth arc rather than two straight segments.
      const control = {
        x: 2 * middle.x - (origin.x + end.x) / 2,
        y: 2 * middle.y - (origin.y + end.y) / 2,
      }
      const frames = Array.from({ length: particleTiming.samples + 1 }, (_, step) => {
        const t = step / particleTiming.samples
        const point = {
          x: (1 - t) ** 2 * origin.x + 2 * (1 - t) * t * control.x + t ** 2 * end.x,
          y: (1 - t) ** 2 * origin.y + 2 * (1 - t) * t * control.y + t ** 2 * end.y,
        }
        const scale = t < 0.5 ? 0.4 + 1.2 * t : 1 - 0.8 * (t - 0.5)
        return {
          transform: `translate(${point.x - particleTiming.size / 2}px, ${point.y - particleTiming.size / 2}px) scale(${scale})`,
        }
      })
      const animation = particle.animate(frames, {
        duration: particleTiming.duration,
        delay: index * particleTiming.gap,
        easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
        fill: 'both',
      })

      const motion = groupAnimations([animation], animation)
      void motion.finished.then(() => particle.remove())
      return motion
    }),
  )
}

function centre(rect: DOMRect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}
