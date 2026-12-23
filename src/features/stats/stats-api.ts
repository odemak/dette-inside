import { postInBackground } from '../../platform/http/http'
import type { ActiveSave, GameCommand, GameMode, RulesetVersion } from '../game/engine'
import { settingsState } from '../settings/settings-state.svelte'

/**
 * Anonymous statistics: counts and played games, never anything that tells one
 * player from another (no identifier, not even the save's). The server
 * (`server/worker.ts`) checks every event and replays the games.
 */
export type StatsEvent =
  | { type: 'open'; device: 'touch' | 'mouse'; isInstalled: boolean }
  | { type: 'start'; mode: GameMode }
  | {
      type: 'end'
      mode: GameMode
      rulesetVersion: RulesetVersion
      seed: number
      commands: GameCommand[]
      isAbandoned: boolean
      /** Since the start of the run, breaks included. */
      minutes: number
    }
  | { type: 'error'; message: string }

/** The player can turn statistics off; the dev server never sends any. */
function send(event: StatsEvent) {
  if (!import.meta.env.PROD || !settingsState.sendStatistics) return
  postInBackground('/api/stats', event)
}

export function recordOpening(isInstalled: boolean) {
  const device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'
  send({ type: 'open', device, isInstalled })
}

export function recordRunStart(mode: GameMode) {
  send({ type: 'start', mode })
}

export function recordRunEnd(save: ActiveSave, isAbandoned: boolean) {
  const { mode, rulesetVersion, seed, commands, startedAt } = save
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(startedAt)) / 60_000))
  send({ type: 'end', mode, rulesetVersion, seed, commands, isAbandoned, minutes })
}

export function recordError(error: unknown) {
  const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)
  send({ type: 'error', message: message.slice(0, 1000) })
}
