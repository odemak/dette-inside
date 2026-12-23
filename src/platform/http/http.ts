/** Sends JSON without waiting for an answer, even while the page closes; a failure is silent. */
export function postInBackground(path: string, data: unknown) {
  try {
    navigator.sendBeacon(path, JSON.stringify(data))
  } catch {
    // Blocked by the browser: nothing depends on it.
  }
}
