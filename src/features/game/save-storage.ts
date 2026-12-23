import { readJson, removeItem, writeJson } from '../../platform/storage/storage'
import { decodeSave, type ActiveSave } from './engine'

/** The single run in progress; finished runs are not kept during the beta. */
const activeSaveKey = 'dette-inside.active-save'

/** Returns the stored run in progress, or null when missing or corrupt (a corrupt one is removed). */
export function readActiveSave(): ActiveSave | null {
  const value = readJson<unknown>(activeSaveKey)
  if (value === null) return null

  const save = decodeSave(value)
  if (save?.status === 'active') return save

  console.warn('Discarded an invalid local save.')
  clearActiveSave()
  return null
}

/** Persists the run after each accepted command; a storage failure never stops the game. */
export function writeActiveSave(save: ActiveSave) {
  writeJson(activeSaveKey, save)
}

export function clearActiveSave() {
  removeItem(activeSaveKey)
}
