<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fade } from 'svelte/transition'
  import { quickFade } from './transitions'

  /**
   * A small modal card over a dimmed backdrop: title, content and a row of
   * actions. The first action button gets the focus, so the default choice is
   * one key press away; put the safe or main choice first. It fades in and
   * out; a new `contentKey` fades the title and content in again, for a
   * sequence of dialogs on one backdrop.
   */
  let {
    title,
    role = 'dialog',
    contentKey,
    children,
    actions,
  }: {
    title: string
    /** `alertdialog` for a confirmation that interrupts an action. */
    role?: 'dialog' | 'alertdialog'
    contentKey?: unknown
    children: Snippet
    actions: Snippet
  } = $props()

  const id = $props.id()

  function focusFirstAction(dialog: HTMLElement) {
    dialog.querySelector<HTMLElement>('.dialog__actions button')?.focus({ preventScroll: true })
  }
</script>

<div class="dialog-backdrop" transition:fade={quickFade}>
  <div
    class="dialog"
    {role}
    aria-modal="true"
    aria-labelledby={`${id}-title`}
    aria-describedby={`${id}-content`}
    {@attach focusFirstAction}
  >
    {#key contentKey}
      <div class="dialog__body" in:fade={quickFade}>
        <h2 id={`${id}-title`} class="dialog__title">{title}</h2>
        <div id={`${id}-content`} class="dialog__content">{@render children()}</div>
      </div>
    {/key}
    <div class="dialog__actions">{@render actions()}</div>
  </div>
</div>

<style>
  .dialog-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 16px;
    background: rgb(0 0 0 / 60%);
  }

  /* Same card as the app modals. */
  .dialog {
    display: flex;
    flex-direction: column;
    gap: 16px;
    box-sizing: border-box;
    width: min(100%, 28rem);
    padding: 24px;
    border-radius: 16px;
    background: white;
    box-shadow: 0 16px 48px rgb(0 0 0 / 35%);
    color: var(--color-blue);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
  }

  .dialog__body {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .dialog__title {
    margin: 0;
    font-size: var(--font-size-title);
    text-transform: uppercase;
  }

  .dialog__content {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .dialog__content :global(p) {
    margin: 0;
  }

  .dialog__actions {
    display: flex;
    gap: 8px;
  }
</style>
