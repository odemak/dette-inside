import { expect, test } from 'vitest'
import { findRuleset } from '../../rulesets/rulesets'
import finishedExample from '../../../../saves/finished.example.json'
import inProgressExample from '../../../../saves/in-progress.example.json'
import { replayGame } from './replay'
import { decodeSave, type Save } from './save'

test.each([
  ['in-progress', inProgressExample, 'active'],
  ['finished', finishedExample, 'finished'],
])('decodes and replays the %s example save', (_name, example, status) => {
  const save = decodeSave(example)

  if (save === null) throw new Error('Expected the example save to decode.')

  const ruleset = findRuleset(save.rulesetVersion)
  if (ruleset === null) throw new Error('Expected the example ruleset to be bundled.')

  const replay = replayGame(ruleset, save.seed, save.mode, save.commands)

  expect(replay.accepted).toBe(true)
  expect(save.status).toBe(status)
  expect(replay.game.status).toBe(status)
})

test.each<[string, unknown]>([
  ['not an object', 'save'],
  ['an unknown format', { ...inProgressExample, format: 2 }],
  ['an unknown mode', { ...inProgressExample, mode: 'random' }],
  ['a malformed ruleset version', { ...inProgressExample, rulesetVersion: '1.0' }],
  ['a negative seed', { ...inProgressExample, seed: -1 }],
  ['an invalid start date', { ...inProgressExample, startedAt: 'yesterday' }],
  ['an unknown command', { ...inProgressExample, commands: [['x']] }],
  ['a move to an unknown zone', { ...inProgressExample, commands: [['m', 'd1', 'attic']] }],
  ['a fridge command without a boolean', { ...inProgressExample, commands: [['f', 'open']] }],
  ['a finished save without its end date', { ...finishedExample, finishedAt: undefined }],
  ['an active save with an end date', { ...inProgressExample, finishedAt: '2026-11-17T12:00:00Z' }],
])('rejects a save with %s', (_name, value) => {
  expect(decodeSave(value)).toBeNull()
})

test('returns the decoded save unchanged', () => {
  const save: Save | null = decodeSave(inProgressExample)

  expect(save).toEqual(inProgressExample)
})
