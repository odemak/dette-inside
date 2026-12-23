/**
 * Local storage that never throws: storage can be blocked (private modes,
 * refused cookies, some webviews) or full, and losing a value must never stop
 * the app. Failures are reported with `console.warn`.
 */

/** The stored JSON value, or null when missing, unreadable or not valid JSON. */
export function readJson<T>(key: string): T | null {
  try {
    const value = localStorage.getItem(key)
    return value === null ? null : (JSON.parse(value) as T)
  } catch (error) {
    console.warn(`Could not read local storage: ${key}`, error)
    return null
  }
}

export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.warn(`Could not write local storage: ${key}`, error)
  }
}

export function removeItem(key: string) {
  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.warn(`Could not remove from local storage: ${key}`, error)
  }
}
