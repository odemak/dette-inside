import { expect, test } from 'vitest'
import { formatDate, formatInteger } from './i18n'

test('groups thousands with the locale separator', () => {
  expect(formatInteger(0, 'fr')).toBe('0')
  expect(formatInteger(999, 'fr')).toBe('999')
  expect(formatInteger(3600, 'fr')).toBe('3.600')
  expect(formatInteger(1234567, 'en')).toBe('1,234,567')
  expect(formatInteger(-3600, 'en')).toBe('-3,600')
})

test('writes a date as day, month and year', () => {
  expect(formatDate('2026-12-01T12:00:00Z', 'fr')).toBe('1 décembre 2026')
})
