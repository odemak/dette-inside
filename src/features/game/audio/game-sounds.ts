import boo from '../../../assets/audio/boo.mp3'
import cardAppears from '../../../assets/audio/card-appears.mp3'
import ceilingDisappear from '../../../assets/audio/ceiling-disappear.wav'
import cheers from '../../../assets/audio/cheers.mp3'
import click from '../../../assets/audio/click.wav'
import debtIncrease from '../../../assets/audio/debt-increase.wav'
import fireDisappear from '../../../assets/audio/fire-disappear.wav'
import fridgeClose from '../../../assets/audio/fridge-close.mp3'
import fridgeDisappear from '../../../assets/audio/fridge-disappear.wav'
import fridgeOpen from '../../../assets/audio/fridge-open.mp3'
import sliceScreen from '../../../assets/audio/slice-screen.wav'
import wooshHeld from '../../../assets/audio/woosh-held-2.wav'
import wooshPlace from '../../../assets/audio/woosh-place.wav'
import { playEffect, playTone } from '../../../platform/audio/audio'

/** Every moment of play that makes a sound from a file. */
export type GameSound =
  | 'deal-appear'
  | 'deal-place'
  | 'pick-up'
  | 'place-card'
  | 'return-card'
  | 'fridge-open'
  | 'fridge-close'
  | 'freeze-step'
  | 'fridge-frozen'
  | 'burn-step'
  | 'debt-burned'
  | 'ceiling-cleared'
  | 'cellar-interest'
  | 'turn-end'
  | 'victory'
  | 'defeat'
  | 'ending-band'

export type SoundSpec = {
  file: string
  /** Multiplies the effects channel volume, in [0, 1]. */
  volume: number
  /**
   * Milliseconds after the moment the director names. Negative plays it
   * sooner: before a moment still to come, or else by skipping the file's start.
   */
  delay: number
  pitchVariation?: number
}

/** Moments that share a sound and its tuning: one row in the dev sound panel. */
const cardLanding: SoundSpec = { file: wooshPlace, volume: 1, delay: 0, pitchVariation: 0.05 }
const debtStep: SoundSpec = { file: debtIncrease, volume: 1, delay: 0, pitchVariation: 0.05 }

/** The one table to edit when a sound changes; the dev sound panel tunes it live. */
export const gameSounds: Record<GameSound, SoundSpec> = {
  'deal-appear': { file: cardAppears, volume: 1, delay: 0, pitchVariation: 0.05 },
  // `deal-place`, `place-card` and `return-card` are timed from the landing; the
  // file's impact comes 80 ms in.
  'deal-place': { file: wooshPlace, volume: 1, delay: -100, pitchVariation: 0.05 },
  'pick-up': { file: wooshHeld, volume: 0.4, delay: 0, pitchVariation: 0.05 },
  'place-card': cardLanding,
  'return-card': cardLanding,
  'fridge-open': { file: fridgeOpen, volume: 1, delay: 0 },
  'fridge-close': { file: fridgeClose, volume: 1, delay: 0 },
  'freeze-step': debtStep,
  'fridge-frozen': { file: fridgeDisappear, volume: 0.3, delay: 0 },
  'burn-step': debtStep,
  'debt-burned': { file: fireDisappear, volume: 0.3, delay: 0, pitchVariation: 0.05 },
  'ceiling-cleared': { file: ceilingDisappear, volume: 0.5, delay: 0 },
  'cellar-interest': debtStep,
  'turn-end': { file: click, volume: 1, delay: 0 },
  // The two endings: the term ran its course, or the removal from office.
  victory: { file: cheers, volume: 0.4, delay: 500 },
  defeat: { file: boo, volume: 0.4, delay: 500 },
  // The band slides in from 1000 to 1500 ms (`GameOverMenu.svelte`); the
  // file is loudest 300 ms in.
  'ending-band': { file: sliceScreen, volume: 0.6, delay: 1080 },
}

/**
 * Plays `sound`; `atMs` moves its moment later, e.g. to a landing still to come.
 * Returns how to fade it out, like `playEffect`.
 */
export function playGameSound(sound: GameSound, atMs = 0) {
  const { file, volume, delay, pitchVariation } = gameSounds[sound]
  return playEffect(file, { volume, pitchVariation, delay: atMs + delay })
}

/**
 * The score's xylophone: one note per landing, climbing a major pentatonic scale
 * from C5. Turned off for now by its volume.
 */
export const scoreSound: Omit<SoundSpec, 'file'> = { volume: 0, delay: 0 }

const pentatonicSteps = [0, 2, 4, 7, 9] as const
const scoreNoteCount = 15
let scoreNoteIndex = 0

/** Starts the climb again from the first note; called once per command presented. */
export function resetScoreNotes() {
  scoreNoteIndex = 0
}

export function playScoreNote() {
  const index = Math.min(scoreNoteIndex, scoreNoteCount - 1)
  scoreNoteIndex += 1
  const semitones =
    12 * Math.floor(index / pentatonicSteps.length) +
    pentatonicSteps[index % pentatonicSteps.length]
  playTone(523.25 * 2 ** (semitones / 12), scoreSound)
}
