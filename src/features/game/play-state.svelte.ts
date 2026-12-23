import type { ZoneId } from './engine'

/** Player-facing interaction state of the play screen, outside the presentation. */
export const playState = $state({
  /** The zone whose help dialog is open. */
  helpZone: null as ZoneId | null,
  /**
   * The zones' "?" help buttons, toggled from the toolbar for the session:
   * hidden by default, shown by the tutorial.
   */
  isZoneHelpShown: false,
  /** Asking before opening a freezing fridge, which would reset its progress. */
  isFridgeConfirmationOpen: false,
  /**
   * The last input was a key rather than a pointer: the keyboard player gets
   * the focus on the desk's first card at each turn start and the shortcut
   * hints, a mouse player neither.
   */
  isUsingKeyboard: false,
})
