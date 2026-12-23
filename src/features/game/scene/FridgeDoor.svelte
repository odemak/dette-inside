<script lang="ts" module>
  import fridgeDoor0 from '../../../assets/images/fridge-door-0.svg'
  import fridgeDoor1 from '../../../assets/images/fridge-door-1.svg'
  import fridgeDoor2 from '../../../assets/images/fridge-door-2.svg'
  import fridgeDoor3 from '../../../assets/images/fridge-door-3.svg'
  import fridgeDoor4 from '../../../assets/images/fridge-door-4.svg'

  const frames = [fridgeDoor0, fridgeDoor1, fridgeDoor2, fridgeDoor3, fridgeDoor4]

  /** Door frames at rest; the door animation travels between them. */
  export const fridgeDoorFrames = { closed: 0, open: frames.length - 1 }
</script>

<script lang="ts">
  import type { Attachment } from 'svelte/attachments'

  let {
    isOpen,
    frame = null,
    onReady,
  }: {
    isOpen: boolean
    /** Frame forced by a running animation; the rest frame otherwise. */
    frame?: number | null
    onReady: () => void
  } = $props()

  const visibleFrame = $derived(frame ?? (isOpen ? fridgeDoorFrames.open : fridgeDoorFrames.closed))

  /**
   * Prevents a first door motion from swapping in an undecoded frame. A
   * decoding failure must not leave the fridge control disabled forever.
   */
  const decodeFrames: Attachment<HTMLDivElement> = (container) => {
    let disposed = false

    void Promise.all([...container.querySelectorAll('img')].map((image) => image.decode()))
      .catch((error: unknown) => {
        console.warn('Fridge door frames could not be pre-decoded.', error)
      })
      .then(() => {
        if (!disposed) onReady()
      })

    return () => {
      disposed = true
    }
  }
</script>

<div class="fridge-door" aria-hidden="true" {@attach decodeFrames}>
  {#each frames as source, index (source)}
    <img
      class:fridge-door__frame--visible={index === visibleFrame}
      class="fridge-door__frame"
      src={source}
      alt=""
      decoding="async"
    />
  {/each}
</div>

<style>
  .fridge-door {
    position: absolute;
    top: 144px;
    left: 160px;
    z-index: var(--layer-fridge-door);
    width: 272px;
    height: 368px;
    pointer-events: none;
  }

  .fridge-door__frame {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
  }

  .fridge-door__frame--visible {
    opacity: 1;
  }
</style>
