import { defaultPreferences, type Preferences } from './settings'

/** Live preferences; the volumes stay in `platform/audio`'s `audioState`. */
export const settingsState: Preferences = $state({ ...defaultPreferences })
