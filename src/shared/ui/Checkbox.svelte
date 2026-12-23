<script lang="ts">
  /** A labelled checkbox in the brand style: a blue box with a red check. */
  let { label, checked = $bindable(false) }: { label: string; checked?: boolean } = $props()
</script>

<label class="checkbox">
  <input class="checkbox__input" type="checkbox" bind:checked />
  <span>{label}</span>
</label>

<style>
  /* Hugs its content, even as a child of a stretching flex column. */
  .checkbox {
    display: flex;
    align-self: flex-start;
    gap: 8px;
    align-items: center;
    color: inherit;
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    cursor: pointer;
  }

  .checkbox__input {
    box-sizing: border-box;
    flex: none;
    display: grid;
    place-content: center;
    width: 20px;
    height: 20px;
    margin: 0;
    border: 2px solid var(--color-blue);
    border-radius: 6px;
    background: var(--color-white);
    appearance: none;
    cursor: pointer;
  }

  .checkbox__input::before {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: var(--color-red);
    content: '';
    transform: scale(0);
    transition: transform 120ms ease-out;
  }

  .checkbox__input:checked::before {
    transform: scale(1);
  }
</style>
