import { audioState } from './audio-state.svelte'

/**
 * Short sound effects through the Web Audio API. `prepareAudio()` does the slow
 * work behind the loading screen. Browsers only start audio after a user
 * gesture: `unlockAudio()`, called on every click or key press, starts it;
 * sounds requested before that are dropped.
 * Every failure (no audio, missing file, decoding) is silent: sound never
 * breaks the game.
 */

export type EffectOptions = {
  /** Multiplies the effects channel volume, in [0, 1]. */
  volume?: number
  /** Random detune in ±this fraction of the playback rate, so repeats do not sound mechanical. */
  pitchVariation?: number
  /**
   * Milliseconds until the sound is heard: it starts sooner by the output's
   * own latency, as far as the wait allows. Negative skips the file's first
   * milliseconds.
   */
  delay?: number
}

export type ToneOptions = Pick<EffectOptions, 'volume' | 'delay'>

let context: AudioContext | null = null
const buffers = new Map<string, AudioBuffer>()

/** Opens the audio context, still silent, then downloads and decodes every sound. */
export async function prepareAudio(urls: readonly string[]) {
  try {
    context = new AudioContext()
  } catch {
    return
  }
  const audio = context
  await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await fetch(url)
        buffers.set(url, await audio.decodeAudioData(await response.arrayBuffer()))
      } catch {
        // This sound stays silent.
      }
    }),
  )
}

/** Starts the audio context; call it from a user gesture. */
export function unlockAudio() {
  if (context && context.state !== 'running') context.resume().catch(() => {})
}

/**
 * Plays one effect on the effects channel, honouring its volume and mute.
 * Returns how to fade it out before its end, or nothing if it did not play.
 */
export function playEffect(
  url: string,
  { volume = 1, pitchVariation = 0, delay = 0 }: EffectOptions = {},
): ((durationMs: number) => void) | undefined {
  const audio = runningContext()
  const buffer = buffers.get(url)
  if (!audio || !buffer) return undefined
  const source = audio.createBufferSource()
  const gain = audio.createGain()
  source.buffer = buffer
  source.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchVariation
  gain.gain.value = audioState.effects.volume * volume
  source.connect(gain).connect(audio.destination)
  source.start(startTime(audio, delay), Math.max(0, -delay) / 1000)

  return (durationMs) => {
    const end = audio.currentTime + durationMs / 1000
    gain.gain.setValueAtTime(gain.gain.value, audio.currentTime)
    gain.gain.linearRampToValueAtTime(0, end)
    source.stop(end)
  }
}

/** When to start a sound due in `delay` ms. Some browsers do not report their latency. */
function startTime(audio: AudioContext, delay: number) {
  return audio.currentTime + Math.max(0, delay / 1000 - (audio.outputLatency || 0))
}

/** Xylophone-like partials: frequency ratio, level and decay in seconds. */
const tonePartials = [
  { ratio: 1, level: 1, decay: 0.6 },
  { ratio: 3.93, level: 0.25, decay: 0.15 },
  { ratio: 9.2, level: 0.08, decay: 0.05 },
] as const

/** Plays a short synthesised mallet note on the effects channel. */
export function playTone(frequency: number, { volume = 1, delay = 0 }: ToneOptions = {}) {
  const audio = runningContext()
  if (!audio) return
  const startAt = startTime(audio, delay)
  const peak = audioState.effects.volume * volume

  for (const { ratio, level, decay } of tonePartials) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.frequency.value = frequency * ratio
    gain.gain.setValueAtTime(0, startAt)
    gain.gain.linearRampToValueAtTime(peak * level, startAt + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + decay)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(startAt)
    oscillator.stop(startAt + decay)
  }
}

/** The context when the effects channel can be heard, else null. */
function runningContext(): AudioContext | null {
  const channel = audioState.effects
  if (!context || context.state !== 'running' || channel.muted || channel.volume === 0) return null
  return context
}
