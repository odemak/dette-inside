import { expect, test } from 'vitest'
import { settingsState } from '../../settings/settings-state.svelte'
import { playState } from '../play-state.svelte'
import { advanceTutorial, startTutorial } from './tutorial-actions'
import { tutorialState } from './tutorial-state.svelte'

test('guides a run through two dialogs, then turns itself off', () => {
  settingsState.showTutorial = true
  startTutorial()
  expect(tutorialState.step).toBe('welcome')

  advanceTutorial()
  expect(tutorialState.step).toBe('help')

  advanceTutorial()
  expect(tutorialState.step).toBeNull()
  expect(settingsState.showTutorial).toBe(false)
})

test('shows the zones\' "?" buttons with its help dialog', () => {
  settingsState.showTutorial = true
  playState.isZoneHelpShown = false
  startTutorial()
  expect(playState.isZoneHelpShown).toBe(false)

  advanceTutorial()
  expect(playState.isZoneHelpShown).toBe(true)
})

test('stays off once its setting is', () => {
  settingsState.showTutorial = false
  startTutorial()
  expect(tutorialState.step).toBeNull()
})
