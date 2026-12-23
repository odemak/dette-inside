<script lang="ts">
  import type { Attachment } from 'svelte/attachments'
  import type { ZoneId } from '../engine'
  import { zoneLightImage, zoneLightSvg, zoneSilhouettes } from './zone-light-images'

  /**
   * Dims the room and the other zones around the resolving one, like a stage
   * light, cut along the zone's outline from `play-silhouettes.svg`. Only the
   * zones drawn there are lit: those where something happens that the player
   * did not directly cause (never the desk).
   *
   * One layer per zone: changing zone cross-fades two layers linearly, which
   * keeps the darkness almost constant (two 10% layers make 19%).
   */
  let { zone, fade }: { zone: ZoneId | null; fade: number } = $props()

  /** The light drawn at loading (`zone-light-images.ts`), or its SVG drawn live. */
  function showLight(lit: ZoneId, path: string): Attachment<HTMLElement> {
    return (layer) => {
      const image = zoneLightImage(lit) ?? Object.assign(new Image(), { src: zoneLightSvg(path) })
      image.classList.add('zone-spotlight__image')
      layer.append(image)
      return () => image.remove()
    }
  }
</script>

{#each zoneSilhouettes as { lit, path } (lit)}
  <div
    class="zone-spotlight"
    class:zone-spotlight--on={zone === lit}
    style:--spot-fade={`${fade}ms`}
    aria-hidden="true"
    {@attach showLight(lit, path)}
  ></div>
{/each}

<style>
  .zone-spotlight {
    position: absolute;
    inset: 0;
    z-index: var(--layer-zone-light);
    width: 100%;
    height: 100%;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--spot-fade) linear;
    will-change: opacity;
  }

  .zone-spotlight--on {
    opacity: 1;
  }

  .zone-spotlight :global(.zone-spotlight__image) {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
