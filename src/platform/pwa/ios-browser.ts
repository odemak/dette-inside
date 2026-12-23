/** Names an iPhone or iPad browser from its user agent; null on any other system. */
export function describeIosBrowser(userAgent: string): { browser: string; system: string } | null {
  const system = /iPhone|iPod/.test(userAgent) ? 'iOS' : /iPad/.test(userAgent) ? 'iPadOS' : null
  if (!system) return null

  // Every iOS browser claims to be Safari: the others are told by their own mark first.
  const marks = [
    ['CriOS', 'Chrome'],
    ['FxiOS', 'Firefox'],
    ['EdgiOS', 'Edge'],
    ['Version/', 'Safari'],
  ] as const
  const browser = marks.find(([mark]) => userAgent.includes(mark))?.[1] ?? 'ce navigateur'
  return { browser, system }
}
