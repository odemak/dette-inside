import openDialog from '../assets/audio/open-dialog.wav'
import { playEffect, prepareAudio } from '../platform/audio/audio'
import { gameSounds, type SoundSpec } from '../features/game/audio/game-sounds'

/** Interface sounds, outside the game world. */
export type AppSound = 'click' | 'dialog-open'

/**
 * `click` is every button press, toggles included; it shares its
 * tuning with the end of turn. The one table to edit when an interface sound
 * changes; the dev sound panel tunes it live.
 */
export const appSounds: Record<AppSound, SoundSpec> = {
  click: gameSounds['turn-end'],
  'dialog-open': { file: openDialog, volume: 0.5, delay: 0 },
}

export function playAppSound(sound: AppSound) {
  const { file, volume, delay } = appSounds[sound]
  playEffect(file, { volume, delay, pitchVariation: 0.03 })
}

/** Boot task: every sound of the game and the interface, ready before the first click. */
export function prepareSounds() {
  const specs = [...Object.values(gameSounds), ...Object.values(appSounds)]
  return prepareAudio([...new Set(specs.map(({ file }) => file))])
}
