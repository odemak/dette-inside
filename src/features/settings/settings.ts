import type { AudioChannel } from '../../platform/audio/audio-state.svelte'

export type AudioChannelSettings = {
  muted: boolean
  /** In [0, 1]; kept while muted so unmuting restores it. */
  volume: number
}

/** On/off player preferences, stored flat next to the audio settings. */
export type Preferences = {
  /** Ask before opening the fridge while it is freezing (opening resets the progress). */
  confirmFridgeOpening: boolean
  /** Show the keyboard hint bar once the keyboard is used. */
  showKeyboardHints: boolean
  /** Describe a special card's trait while the player handles it. */
  showTraitHints: boolean
  /** Show the advisor's hints under the HUD. */
  showAdvice: boolean
  /** Run the guided first turn; turned off once it is completed. */
  showTutorial: boolean
  /**
   * The single switch for slow devices: each costly effect reads it and takes
   * its lighter form at once, without changing what is prepared at loading.
   */
  reduceEffects: boolean
  /** Send anonymous statistics (`features/stats/`). */
  sendStatistics: boolean
}

/** Player preferences persisted on this device. */
export type Settings = Preferences & {
  audio: Record<AudioChannel, AudioChannelSettings>
}

export const defaultPreferences: Preferences = {
  confirmFridgeOpening: true,
  showKeyboardHints: true,
  showTraitHints: true,
  showAdvice: true,
  showTutorial: true,
  reduceEffects: false,
  sendStatistics: true,
}

export const preferenceKeys = Object.keys(defaultPreferences) as (keyof Preferences)[]

export const defaultSettings: Settings = {
  audio: {
    music: { muted: false, volume: 1 },
    effects: { muted: false, volume: 1 },
  },
  ...defaultPreferences,
}

/**
 * Reads untrusted stored settings field by field: an invalid or missing field
 * falls back to its default without discarding the others.
 */
export function decodeSettings(value: unknown): Settings {
  const audio = field(value, 'audio')
  const preferences = { ...defaultPreferences }
  for (const key of preferenceKeys) {
    const stored = field(value, key)
    if (typeof stored === 'boolean') preferences[key] = stored
  }

  return {
    audio: {
      music: decodeAudioChannel(field(audio, 'music'), defaultSettings.audio.music),
      effects: decodeAudioChannel(field(audio, 'effects'), defaultSettings.audio.effects),
    },
    ...preferences,
  }
}

function decodeAudioChannel(value: unknown, fallback: AudioChannelSettings): AudioChannelSettings {
  const muted = field(value, 'muted')
  const volume = field(value, 'volume')

  return {
    muted: typeof muted === 'boolean' ? muted : fallback.muted,
    volume: typeof volume === 'number' && volume >= 0 && volume <= 1 ? volume : fallback.volume,
  }
}

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined
}
