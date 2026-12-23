<script lang="ts">
  /** A labelled HUD value: the label on top, then the value and its unit on one baseline. */
  let { label, value, unit }: { label: string; value: string; unit: string } = $props()
</script>

<div class="score-module">
  <p class="score-module__label">{label}</p>
  <p class="score-module__data">
    <span class="score-module__value">{value}</span>
    <span class="score-module__unit">{unit}</span>
  </p>
</div>

<style>
  .score-module {
    text-transform: uppercase;
  }

  .score-module__label,
  .score-module__data {
    margin: 0;
  }

  .score-module__label {
    line-height: 1;
    text-align: right;
  }

  .score-module__data {
    display: flex;
    align-items: baseline;
  }

  .score-module__value {
    flex: 1;
    font-family: var(--font-numbers);
    font-size: var(--font-size-title);
    font-weight: 700;
    /* Set by the HUD: tighter in its top row. */
    line-height: var(--score-value-line-height);
    text-align: right;
    text-shadow: -2px -2px 0 var(--color-red);
  }

  .score-module__unit {
    width: 2.65em;
    color: var(--color-red);
    text-align: left;
    /* Keeps the unit's leading space. */
    white-space: pre;
  }
</style>
