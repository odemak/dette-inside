import { expect, test } from 'vitest'
import { decodeSettings, defaultSettings, type Settings } from './settings'

const stored: Settings = {
  audio: {
    music: { muted: true, volume: 0.4 },
    effects: { muted: false, volume: 0.75 },
  },
  confirmFridgeOpening: false,
  showKeyboardHints: false,
  showTraitHints: false,
  showAdvice: false,
  showTutorial: false,
  reduceEffects: true,
  sendStatistics: false,
}

test.each([null, 'settings', 42, []])('uses the defaults for %j', (value) => {
  expect(decodeSettings(value)).toEqual(defaultSettings)
})

test('keeps valid stored settings', () => {
  expect(decodeSettings(stored)).toEqual(stored)
})

test('replaces each invalid field with its default and keeps the others', () => {
  const settings = decodeSettings({
    audio: {
      music: { muted: 'yes', volume: 0.4 },
      effects: { muted: true, volume: 3 },
    },
    confirmFridgeOpening: 'no',
    showKeyboardHints: 1,
  })

  expect(settings).toEqual({
    audio: {
      music: { muted: false, volume: 0.4 },
      effects: { muted: true, volume: 1 },
    },
    confirmFridgeOpening: true,
    showKeyboardHints: true,
    showTraitHints: true,
    showAdvice: true,
    showTutorial: true,
    reduceEffects: false,
    sendStatistics: true,
  })
})
