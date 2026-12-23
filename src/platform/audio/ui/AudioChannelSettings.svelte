<script lang="ts">
  import { audioState, type AudioChannel } from '../audio-state.svelte'
  import musicOffIcon from '../../../assets/icons/music-off.svg'
  import musicOnIcon from '../../../assets/icons/music-on.svg'
  import soundOffIcon from '../../../assets/icons/sound-off.svg'
  import soundOnIcon from '../../../assets/icons/sound-on.svg'
  import Button from '../../../shared/ui/Button.svelte'

  let { channel, label }: { channel: AudioChannel; label: string } = $props()

  const icons = {
    music: { on: musicOnIcon, off: musicOffIcon },
    effects: { on: soundOnIcon, off: soundOffIcon },
  }

  const settings = $derived(audioState[channel])

  /** Muting keeps the volume, so unmuting restores it; the slider is locked meanwhile. */
  function toggleMuted() {
    settings.muted = !settings.muted
  }
</script>

<div class="audio-channel">
  <Button
    {label}
    icon={settings.muted ? icons[channel].off : icons[channel].on}
    size="small"
    color="secondary"
    isToggable
    pressed={!settings.muted}
    onclick={toggleMuted}
  />
  <span class="audio-channel__label">{label}</span>
  <input
    class="audio-channel__slider"
    aria-label={`Volume ${label}`}
    type="range"
    min="0"
    max="1"
    step="0.05"
    disabled={settings.muted}
    style:--fill={`${settings.volume * 100}%`}
    bind:value={settings.volume}
  />
</div>

<style>
  .audio-channel {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .audio-channel__label {
    width: 3.6em;
    color: var(--color-blue);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    text-transform: uppercase;
  }

  /* A blue track filled in red up to the volume, with a button-like thumb. */
  .audio-channel__slider {
    flex: 1;
    height: 8px;
    margin: 0;
    border-radius: 4px;
    background: linear-gradient(
      to right,
      var(--color-red) var(--fill),
      var(--color-blue) var(--fill)
    );
    appearance: none;
    cursor: pointer;
  }

  .audio-channel__slider:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .audio-channel__slider::-webkit-slider-thumb {
    width: 20px;
    height: 20px;
    border: 0;
    border-radius: 50%;
    background: var(--color-red);
    box-shadow: -2px -2px 0 var(--color-white);
    appearance: none;
  }

  .audio-channel__slider::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border: 0;
    border-radius: 50%;
    background: var(--color-red);
    box-shadow: -2px -2px 0 var(--color-white);
  }

  .audio-channel__slider:disabled::-webkit-slider-thumb {
    background: var(--color-blue);
  }

  .audio-channel__slider:disabled::-moz-range-thumb {
    background: var(--color-blue);
  }
</style>
