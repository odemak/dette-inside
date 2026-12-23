export type AudioChannel = 'effects' | 'music'

export const audioState = $state({
  effects: { muted: false, volume: 1 },
  music: { muted: false, volume: 1 },
})
