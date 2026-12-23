import { groupAnimations, type Motion } from './motion'

const gainTiming = { appear: 120, fade: 520 }

/**
 * A "+1" rises over a card: it pops in quickly, then shrinks and fades more
 * slowly. The label lives inside the card and removes itself when done.
 */
export function valueGain(card: HTMLElement, text = '+1'): Motion {
  const label = document.createElement('span')
  label.textContent = text
  Object.assign(label.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '2',
    display: 'grid',
    placeItems: 'center',
    color: 'var(--color-white)',
    fontFamily: 'var(--font-numbers)',
    fontSize: 'calc(32 / 40 * 100cqw)',
    fontWeight: '700',
    // Outlined in the card's unit colour so it reads over the white card.
    WebkitTextStroke: 'calc(4 / 40 * 100cqw) #3d3535',
    paintOrder: 'stroke fill',
    pointerEvents: 'none',
  })
  card.append(label)

  const total = gainTiming.appear + gainTiming.fade
  const animation = label.animate(
    [
      { transform: 'scale(0)', opacity: 1, easing: 'ease-out' },
      { transform: 'scale(1)', opacity: 1, offset: gainTiming.appear / total, easing: 'ease-in' },
      { transform: 'scale(0.5)', opacity: 0 },
    ],
    { duration: total, fill: 'forwards' },
  )

  const motion = groupAnimations([animation], animation)
  void motion.finished.then(() => label.remove())
  return motion
}
