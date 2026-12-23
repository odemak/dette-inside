import { animate, steps } from 'animejs'
import { animeMotion, type Motion } from './motion'

const frameDuration = 1_000 / 60
/** Milliseconds the door waits, so it moves on its sound's impact rather than before it. */
const startDelay = 75

type FridgeDoorMotionOptions = {
  fromFrame: number
  toFrame: number
  onFrame: (frame: number) => void
}

/** Plays the prepared door frames at 60 FPS without owning the fridge state. */
export function toggleFridgeDoor({ fromFrame, toFrame, onFrame }: FridgeDoorMotionOptions): Motion {
  const frameCount = Math.abs(toFrame - fromFrame)
  const door = { frame: fromFrame }
  let shownFrame = fromFrame
  onFrame(fromFrame)
  if (frameCount === 0) return { finished: Promise.resolve('completed'), cancel: () => undefined }

  return animeMotion(
    animate(door, {
      frame: toFrame,
      delay: startDelay,
      duration: frameCount * frameDuration,
      ease: steps(frameCount),
      modifier: Math.round,
      onUpdate: () => {
        if (door.frame === shownFrame) return
        shownFrame = door.frame
        onFrame(door.frame)
      },
    }),
  )
}
