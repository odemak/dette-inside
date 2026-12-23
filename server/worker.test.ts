import { beforeEach, expect, test } from 'vitest'
import finishedExample from '../saves/finished.example.json'
import inProgressExample from '../saves/in-progress.example.json'
import worker, { type Env } from './worker'

let rows: [string, Record<string, unknown>][] = []
let isWithinLimit = true

const env: Env = {
  STATS: {
    prepare: () => ({
      bind: (type, data) => ({
        run: async () => rows.push([type as string, JSON.parse(data as string)]),
      }),
    }),
  },
  STATS_LIMIT: { limit: async () => ({ success: isWithinLimit }) },
}

beforeEach(() => {
  rows = []
  isWithinLimit = true
})

async function post(body: unknown, origin = 'https://game.test') {
  const response = await worker.fetch(
    new Request('https://game.test/api/stats', {
      method: 'POST',
      headers: { origin },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    env,
  )
  return response.status
}

function runEnd(save: object, isAbandoned: boolean) {
  return { type: 'end', ...save, isAbandoned, minutes: 8 }
}

test('stores only the known fields of an event', async () => {
  const event = { type: 'open', device: 'touch', isInstalled: false, email: 'someone' }
  expect(await post(event)).toBe(204)
  expect(rows).toEqual([['open', { device: 'touch', isInstalled: false }]])
})

test('computes the score and the ending of a run by replaying it', async () => {
  expect(await post({ ...runEnd(finishedExample, false), score: 9999 })).toBe(204)
  const [type, data] = rows[0]
  expect(type).toBe('end')
  expect(data).toMatchObject({ mode: 'express', reason: 'blocked', turns: 6, minutes: 8 })
  expect(data.score).toBeLessThan(100)
  expect(data).not.toHaveProperty('id')
  expect(data).not.toHaveProperty('startedAt')
})

test('stores an abandoned run', async () => {
  expect(await post(runEnd(inProgressExample, true))).toBe(204)
  expect(rows[0][1]).toMatchObject({ mode: 'classic', reason: 'abandoned', turns: 4 })
})

test.each<[string, unknown]>([
  ['text that is not JSON', 'hello'],
  ['an unknown type', { type: 'visit' }],
  ['a wrong field', { type: 'start', mode: 'daily' }],
  ['a run that does not replay', runEnd({ ...finishedExample, seed: 1 }, false)],
  ['an unfinished run said to be finished', runEnd(inProgressExample, false)],
  ['an unknown ruleset', runEnd({ ...finishedExample, rulesetVersion: '9.9.9' }, false)],
])('refuses %s', async (_name, body) => {
  expect(await post(body)).toBe(400)
  expect(rows).toEqual([])
})

test('refuses other sites, floods and long bodies', async () => {
  const event = { type: 'start', mode: 'classic' }
  expect(await post(event, 'https://elsewhere.test')).toBe(403)
  expect(await post({ type: 'error', message: 'x'.repeat(70_000) })).toBe(413)
  isWithinLimit = false
  expect(await post(event)).toBe(429)
  expect(rows).toEqual([])
})
