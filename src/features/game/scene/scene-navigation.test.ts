import { expect, test } from 'vitest'
import { closestInDirection, type Box, type Direction } from './scene-navigation'

/** The beta's slots as drawn in a 1280 × 800 window: centre x, y, width, height. */
const slots: Record<string, [number, number, number, number]> = {
  fridge0: [282, 216, 40, 70],
  fridge1: [339, 223, 37, 67],
  fridge2: [282, 303, 40, 67],
  fridge3: [339, 306, 37, 65],
  fridge4: [282, 390, 40, 66],
  ceiling0: [520, 130, 40, 60],
  ceiling1: [600, 130, 40, 60],
  ceiling2: [680, 130, 40, 60],
  ceiling3: [760, 130, 40, 60],
  fire0: [605, 360, 40, 60],
  fire1: [675, 360, 40, 60],
  fire2: [605, 430, 40, 60],
  fire3: [675, 430, 40, 60],
  cellar0: [990, 223, 38, 66],
  cellar1: [1048, 217, 41, 69],
  cellar2: [990, 306, 38, 64],
  cellar3: [1048, 303, 41, 67],
  cellar4: [1048, 388, 41, 65],
  desk0: [533, 639, 84, 76],
  desk1: [640, 639, 78, 76],
  desk2: [747, 639, 84, 76],
}
const names = Object.keys(slots)
const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' } as const
const directions = Object.keys(opposite) as Direction[]

function box(name: string): Box {
  const [x, y, width, height] = slots[name]
  return { x, y, width, height }
}

function move(from: string, direction: Direction, focusable: string[]): string | undefined {
  const others = focusable.filter((name) => name !== from)
  return others[closestInDirection(box(from), others.map(box), direction)]
}

test.each<[string, Direction, string | undefined]>([
  ['desk0', 'right', 'desk1'],
  ['desk2', 'right', 'cellar4'],
  ['desk1', 'up', 'fire2'],
  ['desk1', 'down', undefined],
  ['fridge1', 'right', 'ceiling0'],
  ['fridge3', 'right', 'fire0'],
  ['fridge4', 'up', 'fridge2'],
  ['ceiling3', 'right', 'cellar0'],
  ['fire1', 'right', 'cellar2'],
  ['fire2', 'left', 'fridge4'],
  ['cellar0', 'left', 'ceiling3'],
])('with every slot free, %s %s leads to %s', (from, direction, to) => {
  expect(move(from, direction, names)).toBe(to)
})

test('moves both ways between two cellar cards set diagonally', () => {
  const focusable = ['fridge0', 'fridge1', 'fridge2', 'fridge3', 'fridge4', 'cellar2', 'cellar4']
  expect(move('cellar2', 'down', focusable)).toBe('cellar4')
  expect(move('cellar4', 'up', focusable)).toBe('cellar2')
  expect(move('cellar2', 'left', focusable)).toBe('fridge3')
  expect(move('cellar4', 'left', focusable)).toBe('fridge4')
})

test('reaches every desk and cellar card, and every move has a way back', () => {
  const cards = names.filter((name) => /desk|cellar/.test(name))
  for (let hand = 1; hand < 2 ** cards.length; hand += 1) {
    const focusable = cards.filter((_, index) => (hand >> index) & 1)
    const reached = new Set([focusable[0]])
    for (const from of reached) {
      for (const direction of directions) {
        const to = move(from, direction, focusable)
        if (!to) continue
        reached.add(to)
        expect(move(to, opposite[direction], focusable)).toBeDefined()
      }
    }
    expect([...reached].sort()).toEqual([...focusable].sort())
  }
})
