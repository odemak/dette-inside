import { decodeSave, replayGame } from '../src/features/game/engine'
import { findRuleset } from '../src/features/rulesets/rulesets'

/**
 * The only server code of the beta: it stores the anonymous statistics sent by
 * `features/stats/stats-api.ts`. Cloudflare serves the game's files itself and
 * calls this for any other path.
 */

/** The parts used of Cloudflare's bindings, declared in `wrangler.jsonc`. */
export type Env = {
  STATS: {
    prepare(query: string): { bind(...values: unknown[]): { run(): Promise<unknown> } }
  }
  STATS_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> }
}

const maximumBodyLength = 64_000

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, origin } = new URL(request.url)
    if (pathname !== '/api/stats') return answer(404)
    if (request.method !== 'POST') return answer(405)
    if (request.headers.get('origin') !== origin) return answer(403)

    // The address only counts requests for a minute; it is never stored.
    const key = request.headers.get('cf-connecting-ip') ?? 'unknown'
    if (!(await env.STATS_LIMIT.limit({ key })).success) return answer(429)

    const body = await request.text()
    if (body.length > maximumBodyLength) return answer(413)
    const event = checkedEvent(body)
    if (event === null) return answer(400)

    await env.STATS.prepare('INSERT INTO events (type, data) VALUES (?, ?)')
      .bind(event.type, JSON.stringify(event.data))
      .run()
    return answer(204)
  },
}

function answer(status: number) {
  return new Response(null, { status })
}

/** Keeps only the known fields of a valid event, or returns null. */
function checkedEvent(body: string): { type: string; data: Record<string, unknown> } | null {
  const event = parseObject(body)
  switch (event?.type) {
    case 'open': {
      const { device, isInstalled } = event
      const isValid = (device === 'touch' || device === 'mouse') && typeof isInstalled === 'boolean'
      return isValid ? { type: 'open', data: { device, isInstalled } } : null
    }
    case 'start': {
      const { mode } = event
      return mode === 'classic' || mode === 'express' ? { type: 'start', data: { mode } } : null
    }
    case 'end':
      return checkedRunEnd(event)
    case 'error': {
      const { message } = event
      return typeof message === 'string'
        ? { type: 'error', data: { message: message.slice(0, 1000) } }
        : null
    }
    default:
      return null
  }
}

/** Replays the run, so its score and its ending are the engine's, not the sender's. */
function checkedRunEnd(event: Record<string, unknown>) {
  const { mode, rulesetVersion, seed, commands, isAbandoned, minutes } = event
  // A run is checked like a save; the fields a save adds are never sent.
  const save = decodeSave({
    format: 1,
    id: 'stats',
    status: 'active',
    startedAt: '2026-01-01T00:00:00Z',
    mode,
    rulesetVersion,
    seed,
    commands,
  })
  const ruleset = save && findRuleset(save.rulesetVersion)
  if (!ruleset || typeof isAbandoned !== 'boolean' || !Number.isSafeInteger(minutes)) return null

  const { accepted, game } = replayGame(ruleset, save.seed, save.mode, save.commands)
  if (!accepted || (game.status === 'active') !== isAbandoned) return null

  return {
    type: 'end',
    data: {
      mode,
      reason: game.endReason ?? 'abandoned',
      score: game.score,
      turns: game.turn,
      minutes,
      rulesetVersion,
      seed,
      commands,
    },
  }
}

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}
