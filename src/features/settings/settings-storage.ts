import { readJson, writeJson } from '../../platform/storage/storage'
import { decodeSettings, type Settings } from './settings'

const settingsKey = 'dette-inside.settings'

/** Stored settings, with defaults for anything missing or invalid. */
export function readSettings(): Settings {
  return decodeSettings(readJson<unknown>(settingsKey))
}

/** A storage failure only loses the preference, never stops the app. */
export function writeSettings(settings: Settings) {
  writeJson(settingsKey, settings)
}
