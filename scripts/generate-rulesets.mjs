/**
 * Validates every canonical ruleset in server/rulesets/ and generates the
 * client catalogue (src/generated/rulesets.ts). Runs before dev, check, test
 * and the CLI (and so before build, which runs check); any invalid ruleset
 * stops the command.
 *
 * Two layers: this script checks the cross-field invariants the type cannot
 * express; the shape is checked by TypeScript, since every generated ruleset
 * `satisfies Ruleset` (missing or extra keys, wrong types). Rulesets are
 * trusted project data: the client and the V1 server both use these files,
 * never one sent by a player.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const rulesetsDirectory = resolve(projectRoot, 'server/rulesets')
const generatedFile = resolve(projectRoot, 'src/generated/rulesets.ts')

const zoneIds = ['desk', 'fire', 'fridge', 'ceiling', 'cellar']
const updateSteps = ['fridge', 'fire', 'cellar', 'deal']
const debtTraits = ['antifreeze', 'fireproof', 'fragile', 'urgent']
const versionPattern = /^\d+\.\d+\.\d+$/

async function readJson(file) {
  return JSON.parse(await readFile(resolve(rulesetsDirectory, file), 'utf8'))
}

/** Returns every broken invariant of one ruleset; the shape is type-checked separately (see above). */
function rulesetErrors(file, ruleset) {
  const errors = []
  const check = (condition, message) => {
    if (!condition) errors.push(`${file}: ${message}`)
  }
  const isPositiveInteger = (value) => Number.isInteger(value) && value > 0

  check(versionPattern.test(ruleset.version ?? ''), 'version must be major.minor.patch')
  check(
    file === `${String(ruleset.version).replaceAll('.', '-')}.json`,
    'file name must match version',
  )

  const values = ruleset.debt?.values ?? []
  const distribution = ruleset.debt?.distribution ?? []
  check(
    values.length > 0 && values.every(isPositiveInteger),
    'debt.values must be positive integers',
  )
  check(distribution[0]?.fromTurn === 1, 'debt.distribution must start at turn 1')
  distribution.forEach((entry, index) => {
    const label = `debt.distribution[${index}]`
    if (index > 0) {
      check(entry.fromTurn > distribution[index - 1].fromTurn, `${label}.fromTurn must increase`)
    }
    check(entry.weights?.length === values.length, `${label}.weights must match debt.values length`)
    check(
      entry.weights?.every((weight) => weight >= 0),
      `${label}.weights must not be negative`,
    )
    check(
      entry.weights?.some((weight) => weight > 0),
      `${label}.weights must have a positive total`,
    )
  })

  const traits = ruleset.debt?.traits ?? []
  check(traits[0]?.fromTurn === 1, 'debt.traits must start at turn 1')
  traits.forEach((entry, index) => {
    const label = `debt.traits[${index}]`
    const weights = Object.entries(entry.weights ?? {})
    if (index > 0) {
      check(entry.fromTurn > traits[index - 1].fromTurn, `${label}.fromTurn must increase`)
    }
    check(entry.rate >= 0 && entry.rate <= 1, `${label}.rate must be between 0 and 1`)
    check(
      weights.every(([trait, weight]) => debtTraits.includes(trait) && weight >= 0),
      `${label}.weights must give known traits a non-negative weight`,
    )
    check(
      entry.rate === 0 || weights.some(([, weight]) => weight > 0),
      `${label}.weights must have a positive total when rate is positive`,
    )
  })

  check(isPositiveInteger(ruleset.turn?.debtsDealt), 'turn.debtsDealt must be a positive integer')
  const updateOrder = ruleset.turn?.updateOrder ?? []
  check(
    updateOrder.length === updateSteps.length &&
      updateSteps.every((step) => updateOrder.includes(step)),
    `turn.updateOrder must list each of ${updateSteps.join(', ')} exactly once`,
  )

  const zones = ruleset.zones ?? {}
  for (const [path, value] of [
    ['zones.fire.capacity', zones.fire?.capacity],
    ['zones.fire.turnsPerValue', zones.fire?.turnsPerValue],
    ['zones.fridge.capacity', zones.fridge?.capacity],
    ['zones.fridge.freezeTurns', zones.fridge?.freezeTurns],
    ['zones.ceiling.capacity', zones.ceiling?.capacity],
    ['zones.cellar.capacity', zones.cellar?.capacity],
    ['zones.cellar.valueIncreasePerTurn', zones.cellar?.valueIncreasePerTurn],
    ['zones.cellar.maximumValue', zones.cellar?.maximumValue],
    ['modes.express.turns', ruleset.modes?.express?.turns],
  ]) {
    check(isPositiveInteger(value), `${path} must be a positive integer`)
  }

  check(
    Object.keys(ruleset.moves ?? {})
      .sort()
      .join() === 'cellar,desk',
    'moves must define exactly desk and cellar',
  )
  for (const [source, destinations] of Object.entries(ruleset.moves ?? {})) {
    check(
      destinations.every((zone) => zoneIds.includes(zone) && zone !== 'desk'),
      `moves.${source} contains an unknown or forbidden destination`,
    )
  }

  return errors
}

const manifest = await readJson('manifest.json')
const files = (await readdir(rulesetsDirectory))
  .filter((file) => file.endsWith('.json') && file !== 'manifest.json')
  .sort()
const rulesets = await Promise.all(
  files.map(async (file) => ({ file, ruleset: await readJson(file) })),
)

const errors = rulesets.flatMap(({ file, ruleset }) => rulesetErrors(file, ruleset))
if (!rulesets.some(({ ruleset }) => ruleset.version === manifest.defaultVersion)) {
  errors.push(`manifest.json: defaultVersion ${manifest.defaultVersion} has no ruleset file`)
}
if (errors.length > 0) {
  throw new Error(`Invalid rulesets:\n- ${errors.join('\n- ')}`)
}

const constantName = (version) => `ruleset_${version.replaceAll('.', '_')}`
const source = [
  '// Generated by scripts/generate-rulesets.mjs from server/rulesets/. Do not edit.',
  "import type { Ruleset } from '../features/game/engine'",
  '',
  ...rulesets.map(
    ({ ruleset }) =>
      `const ${constantName(ruleset.version)} = ${JSON.stringify(ruleset)} satisfies Ruleset`,
  ),
  '',
  `export const rulesets: readonly Ruleset[] = [${rulesets.map(({ ruleset }) => constantName(ruleset.version)).join(', ')}]`,
  `export const defaultRuleset: Ruleset = ${constantName(manifest.defaultVersion)}`,
  '',
].join('\n')

await mkdir(dirname(generatedFile), { recursive: true })
await writeFile(generatedFile, source)
