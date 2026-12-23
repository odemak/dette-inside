<script lang="ts">
  /**
   * Filled brand button. `icon` (an imported SVG using `currentColor`) makes it
   * an icon-only round button; `label` then becomes its accessible name.
   * `size` sets the text size (`global.css`), the rest follows; `isRound` makes a
   * one-character label round, like an icon button. A secondary button is
   * light (white with blue text), like a toggle that is off; a toggle is
   * light while off and filled while pressed.
   */
  let {
    label,
    onclick,
    icon,
    isToggable = false,
    pressed = false,
    disabled = false,
    color = 'primary',
    size = 'medium',
    isRound = false,
    ariaLabel,
    tabindex,
  }: {
    label: string
    onclick: () => void
    icon?: string
    isToggable?: boolean
    pressed?: boolean
    disabled?: boolean
    /** `ice`: the fridge's blue, for its door control. */
    color?: 'primary' | 'secondary' | 'ice'
    size?: 'small' | 'medium' | 'large'
    isRound?: boolean
    /** Accessible name when the visible label is not enough (e.g. "?"). */
    ariaLabel?: string
    /** -1 keeps a button that has its own key out of the Tab order. */
    tabindex?: number
  } = $props()

  const isLight = $derived(isToggable ? !pressed : color === 'secondary')
</script>

<button
  type="button"
  class={`button button--${color} button--${size}`}
  class:button--light={isLight}
  class:button--icon={icon !== undefined}
  class:button--round={isRound}
  aria-label={ariaLabel ?? (icon ? label : undefined)}
  title={ariaLabel ?? (icon ? label : undefined)}
  aria-pressed={isToggable ? pressed : undefined}
  {disabled}
  {tabindex}
  {onclick}
>
  {#if icon}
    <span class="button__icon" style:mask-image={`url("${icon}")`}></span>
  {:else}
    {label}
  {/if}
</button>

<style>
  .button {
    box-sizing: border-box;
    display: grid;
    place-content: center;
    width: 100%;
    height: var(--button-height, 2em);
    padding: 0 16px;
    border: 0;
    border-radius: 0.4em;
    /* The white offset shadow stands in for a ::before copy of the button. */
    box-shadow: -2px -2px 0 var(--color-white);
    background: var(--button-color);
    color: var(--color-white);
    font-family: var(--font-letters);
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
  }

  .button--small {
    font-size: var(--button-small);
  }

  .button--medium {
    font-size: var(--button-medium);
  }

  .button--large {
    font-size: var(--button-large);
  }

  .button--primary {
    --button-color: var(--color-red);
  }

  .button--secondary {
    --button-color: var(--color-blue);
  }

  .button--ice {
    --button-color: #2b70ad;
  }

  .button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--button-color) 85%, black);
  }

  /* Pressed: the button sinks onto its shadow. */
  .button:active:not(:disabled) {
    box-shadow: 0 0 0 var(--color-white);
    transform: translate(-2px, -2px);
  }

  /*
   * Disabled: the look of the button at half opacity over white, but opaque,
   * so a busy background (the shell's scene) never shows through.
   */
  .button:disabled {
    background: color-mix(in srgb, var(--button-color) 50%, var(--color-white));
    cursor: default;
  }

  /* Off-white, so its offset shadow turns blue to stay visible. */
  .button--light {
    background: var(--color-white);
    box-shadow: -2px -2px 0 var(--color-blue);
    color: var(--button-color);
  }

  .button--light:disabled {
    background: var(--color-white);
    box-shadow: -2px -2px 0 color-mix(in srgb, var(--color-blue) 50%, var(--color-white));
    color: color-mix(in srgb, var(--button-color) 50%, var(--color-white));
  }

  .button--light:hover:not(:disabled) {
    background: color-mix(in srgb, var(--color-white) 85%, black);
  }

  .button--icon,
  .button--round {
    width: var(--button-height, 2em);
    padding: 0;
    border-radius: 50%;
  }

  /* The icon keeps the same proportion of the button at every size. */
  .button__icon {
    display: block;
    width: 1em;
    height: 1em;
    background-color: currentColor;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
  }
</style>
