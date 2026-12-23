<script lang="ts">
  /** A keyboard key, in a plain sans-serif so letters and words read as keys; takes the text colour. */
  let { key }: { key: string } = $props()
</script>

<kbd class="kbd">{key}</kbd>

<style>
  .kbd {
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    min-width: 1.5em;
    height: 1.5em;
    padding: 0 0.35em;
    border: 1px solid color-mix(in srgb, currentColor 60%, transparent);
    border-radius: 0.25em;
    color: inherit;
    font-family: system-ui, sans-serif;
    font-size: 0.75em;
    font-weight: 600;
    line-height: 1;
    text-transform: none;
  }
</style>
