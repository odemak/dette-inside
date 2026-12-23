import { audioState } from '../../platform/audio/audio-state.svelte'
import { preferenceKeys, type Preferences, type Settings } from './settings'
import { settingsState } from './settings-state.svelte'
import { readSettings, writeSettings } from './settings-storage'

/** Applies the stored settings at startup to the live states (`audioState`, `settingsState`). */
export function loadSettings() {
  const settings = readSettings()
  audioState.music = { ...settings.audio.music }
  audioState.effects = { ...settings.audio.effects }
  for (const key of preferenceKeys) settingsState[key] = settings[key]
}

/** Writes the current settings; reading them makes a calling `$effect` rerun on every change. */
export function persistSettings() {
  const preferences = Object.fromEntries(
    preferenceKeys.map((key) => [key, settingsState[key]]),
  ) as Preferences
  const settings: Settings = {
    audio: {
      music: { muted: audioState.music.muted, volume: audioState.music.volume },
      effects: { muted: audioState.effects.muted, volume: audioState.effects.volume },
    },
    ...preferences,
  }
  writeSettings(settings)
}
