export type RandomResult = {
  state: number
  value: number
}

/** Advances Mulberry32's seeded state for replayable values in the [0, 1) interval. */
export function nextRandom(state: number): RandomResult {
  const nextState = (state + 0x6d2b79f5) >>> 0
  let value = nextState
  value = Math.imul(value ^ (value >>> 15), value | 1)
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61)

  return {
    state: nextState,
    value: ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296,
  }
}
