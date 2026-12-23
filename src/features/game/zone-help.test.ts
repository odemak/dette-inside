import { expect, test } from 'vitest'
import { defaultRuleset } from '../rulesets/rulesets'
import { zoneIds } from './engine'
import { debtTraitNames, debtTraitRule, zoneHelp, zoneNames } from './zone-help'

test.each(zoneIds)('names and explains the %s zone', (zone) => {
  expect(zoneNames[zone]).not.toBe('')
  expect(zoneHelp(zone, defaultRuleset).length).toBeGreaterThan(0)
})

test('takes its numbers from the ruleset', () => {
  const ruleset = {
    ...defaultRuleset,
    zones: { ...defaultRuleset.zones, fridge: { capacity: 5, freezeTurns: 3 } },
  }

  expect(zoneHelp('fridge', ruleset).join(' ')).toContain('3 tours')
})

test('names each trait and the zone it forbids', () => {
  expect(debtTraitNames.fireproof).toBe('Ignifugée')
  expect(debtTraitRule('fireproof')).toBe('Cette dette ne peut pas aller au feu')
  expect(debtTraitRule('urgent')).toBe('Cette dette ne peut pas aller à la cave')
})
