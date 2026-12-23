import { defaultRuleset, rulesets } from '../../generated/rulesets'
import type { Ruleset, RulesetVersion } from '../game/engine'

/** Ruleset used by new games in this release. */
export { defaultRuleset }

const rulesetsByVersion = new Map(rulesets.map((ruleset) => [ruleset.version, ruleset]))

/** Finds a bundled ruleset by exact version, e.g. to resume a saved game. */
export function findRuleset(version: RulesetVersion): Ruleset | null {
  return rulesetsByVersion.get(version) ?? null
}
