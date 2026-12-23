import type { ZoneId } from '../engine'
import type { SlotPose } from '../scene/slot-layout'
import { groupAnimations, type Motion } from './motion'
import type { MovingDebtCardView } from '../scene/moving-debt-card'

const directTiming = {
  duration: 200,
  easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
}

const elasticTiming = {
  planeDelay: 60,
  planeDuration: 120,
  directionDelay: 0,
  directionDuration: 180,
  translationDelay: 0,
  translationDuration: 480,
  landingDelay: 360,
  landingDuration: 120,
}

/** Reuses the calibrated source-to-focus movement, including desk landings. */
function direct(view: MovingDebtCardView, from: SlotPose, to: SlotPose): Motion {
  const position = view.position.animate([layoutFrom(from), layoutFrom(to)], {
    duration: directTiming.duration,
    easing: directTiming.easing,
    fill: 'forwards',
  })
  const plane = view.plane.animate([planeFrame(from), planeFrame(to)], {
    duration: directTiming.duration,
    easing: directTiming.easing,
    fill: 'forwards',
  })

  return groupAnimations([position, plane], position)
}

/** Sends the held debt toward a non-desk destination with its calibrated flight. */
function elastic(
  view: MovingDebtCardView,
  from: SlotPose,
  to: SlotPose,
  destination: ZoneId,
): Motion {
  const flatSource = { ...from, rotateX: 90 }
  const angle = directionAngle(destination)
  const preparePlane = view.plane.animate([planeFrame(from), planeFrame(flatSource)], {
    delay: elasticTiming.planeDelay,
    duration: elasticTiming.planeDuration,
    easing: directTiming.easing,
    fill: 'forwards',
  })
  const prepareDirection = view.direction.animate(
    [{ transform: 'none' }, { transform: `rotateZ(${angle}deg)` }],
    {
      delay: elasticTiming.directionDelay,
      duration: elasticTiming.directionDuration,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
      fill: 'forwards',
    },
  )
  const translation = view.position.animate([layoutFrom(from), layoutFrom(to)], {
    delay: elasticTiming.translationDelay,
    duration: elasticTiming.translationDuration,
    easing: 'cubic-bezier(0.36, 0, 0.66, -0.56)',
    fill: 'forwards',
  })
  const landingPlane = view.plane.animate([planeFrame(flatSource), planeFrame(to)], {
    delay: elasticTiming.landingDelay,
    duration: elasticTiming.landingDuration,
    easing: 'cubic-bezier(0.32, 0, 0.67, 0)',
    fill: 'forwards',
  })
  const landingDirection = view.direction.animate(
    [{ transform: `rotateZ(${angle}deg)` }, { transform: 'none' }],
    {
      delay: elasticTiming.landingDelay,
      duration: elasticTiming.landingDuration,
      easing: 'cubic-bezier(0.32, 0, 0.67, 0)',
      fill: 'forwards',
    },
  )

  return groupAnimations(
    [preparePlane, prepareDirection, translation, landingPlane, landingDirection],
    translation,
  )
}

function layoutFrom(pose: SlotPose): Keyframe {
  return {
    top: `${pose.y}px`,
    left: `${pose.x}px`,
    width: `${pose.width}px`,
    height: `${pose.height}px`,
  }
}

function planeFrame(pose: SlotPose): Keyframe {
  return {
    transform: `rotateX(${pose.rotateX}deg) rotateY(${pose.rotateY}deg) rotateZ(${pose.rotateZ}deg) scale(${pose.scale})`,
    transformOrigin: `${pose.originX}px ${pose.originY}px`,
  }
}

function directionAngle(destination: ZoneId) {
  if (destination === 'fridge') return -45
  if (destination === 'cellar') return 45
  return 0
}

/** Milliseconds until the card lands in a slot of `destination`, as `direct` or `elastic` moves it. */
function landingTime(destination: ZoneId) {
  if (destination === 'desk') return directTiming.duration
  return elasticTiming.translationDelay + elasticTiming.translationDuration
}

export const debtCardMove = { direct, elastic, landingTime }
