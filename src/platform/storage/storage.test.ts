import { afterEach, expect, test, vi } from 'vitest'
import { readJson, removeItem, writeJson } from './storage'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('never throws when local storage is blocked', () => {
  const blocked = () => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

  expect(readJson('key')).toBeNull()
  expect(() => writeJson('key', { value: 1 })).not.toThrow()
  expect(() => removeItem('key')).not.toThrow()
  expect(warn).toHaveBeenCalledTimes(3)
})

test('reads back what it wrote, and null for invalid JSON', () => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)

  writeJson('key', { value: 1 })
  expect(readJson('key')).toEqual({ value: 1 })
  values.set('key', '{')
  expect(readJson('key')).toBeNull()
  removeItem('key')
  expect(readJson('key')).toBeNull()
})
