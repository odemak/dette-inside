<script lang="ts">
  import AudioChannelSettings from './AudioChannelSettings.svelte'
</script>

<section class="audio-settings" aria-label="Volume">
  <AudioChannelSettings channel="music" label="Musique" />
  <AudioChannelSettings channel="effects" label="FX" />
</section>

<style>
  .audio-settings {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
