export type Screen = 'loading' | 'shell' | 'play'
export type ModalName = 'about' | 'auth' | 'settings' | 'profile' | 'rankings'
export type ModalSize = 'small' | 'large'
export type SceneTransition = 'shell-to-play'

export const appState = $state({
  /** `loading` until the boot tasks are done (`boot.ts`). */
  screen: 'loading' as Screen,
  sceneTransition: null as SceneTransition | null,
  modal: null as { name: ModalName; size: ModalSize } | null,
  /** The play screen's pause menu; modals opened from it stack above it. */
  isPauseMenuOpen: false,
  /** Asking before deleting the saved run from the shell. */
  isSaveDeletionConfirmOpen: false,
  /** Explaining how to get fullscreen where the browser has none. */
  isHomeScreenHelpOpen: false,
  /** An unexpected error happened: only a reload gets the game back. */
  hasFailed: false,
  /** Asking before abandoning the run from the pause menu. */
  isAbandonConfirmOpen: false,
})
