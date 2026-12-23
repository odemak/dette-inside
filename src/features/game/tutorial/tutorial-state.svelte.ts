import type { TutorialStep } from './tutorial'

/** The tutorial step of the open run; null when it is not guided. */
export const tutorialState = $state({
  step: null as TutorialStep | null,
})
