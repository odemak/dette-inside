import { expect, test } from 'vitest'
import { defaultRuleset } from '../rulesets/rulesets'
import { advice } from './advisor'
import { createGame, type Game } from './engine'

const game = createGame(defaultRuleset, 420_042, 'classic')
const base = { game, ruleset: defaultRuleset, idleSeconds: 0, isCardSelected: false }

function withZones(zones: Partial<Game['zones']>): Game {
  return { ...game, zones: { ...game.zones, ...zones } }
}

test('stays quiet while the player is active', () => {
  expect(advice(base)).toBeNull()
})

test('suggests ending the turn once the desk is empty and the player waits', () => {
  const emptyDesk = withZones({ desk: { debts: [] } })

  expect(advice({ ...base, game: emptyDesk, idleSeconds: 5 })).toBeNull()
  expect(advice({ ...base, game: emptyDesk, idleSeconds: 8 })).toMatch(/terminer le tour/)
})

test('suggests selecting a debt after a long wait', () => {
  expect(advice({ ...base, idleSeconds: 20 })).toMatch(/Sélectionnez/)
})

test('recalls the closed, empty fridge when other zones fill up', () => {
  const fullFire = withZones({
    fire: {
      debts: Array.from({ length: defaultRuleset.zones.fire.capacity }, (_, index) => ({
        debt: { id: `f${index}`, value: 9 },
        burnProgress: 0,
      })),
    },
  })

  expect(advice({ ...base, game: fullFire })).toMatch(/frigo est vide et fermé/)
})

test('never interrupts a card being moved or a finished game', () => {
  expect(advice({ ...base, idleSeconds: 60, isCardSelected: true })).toBeNull()
  expect(advice({ ...base, game: { ...game, status: 'finished' }, idleSeconds: 60 })).toBeNull()
})

test('keeps the shown advice while it applies, however active the player is', () => {
  const emptyDesk = withZones({ desk: { debts: [] } })
  const shown = advice({ ...base, game: emptyDesk, idleSeconds: 8 })
  expect(advice({ ...base, game: emptyDesk, idleSeconds: 0 }, shown)).toBe(shown)
  // Acted on: the turn ended and a new hand was dealt.
  expect(advice({ ...base, idleSeconds: 0 }, shown)).toBeNull()
})
