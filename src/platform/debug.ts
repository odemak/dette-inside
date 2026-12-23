const debugStorageKey = 'dette-inside.debug'

/**
 * Keeps development traces opt-out in local builds and absent from production.
 * Set the local-storage key to `off` in the browser console to silence them.
 */
function isDebugEnabled() {
  if (!import.meta.env.DEV) return false

  try {
    return localStorage.getItem(debugStorageKey) !== 'off'
  } catch {
    return true
  }
}

/** Emits concise lifecycle traces without coupling callers to console details. */
export function debugLog(scope: string, event: string, details?: unknown) {
  if (!isDebugEnabled()) return

  const message = `[Dette Inside][${scope}] ${event}`
  if (details === undefined) console.info(message)
  else console.info(message, details)
}
