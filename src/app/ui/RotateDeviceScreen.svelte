<!--
  Asks to turn a touch screen held upright: the game is laid out for
  landscape. CSS alone shows it, from the orientation media feature, so it
  follows every rotation with no script; the app keeps running behind it. A
  page cannot force the orientation (iOS ignores it, Android only allows it in
  fullscreen); the installed PWA locks it from its manifest.
-->
<script lang="ts">
  import rotatePhoneIcon from '../../assets/icons/rotate-phone.svg'
</script>

<div class="rotate-device">
  <!-- A mask, so the icon's `currentColor` lines take the text colour. -->
  <span class="rotate-device__icon" style:mask-image={`url("${rotatePhoneIcon}")`}></span>
  <p class="rotate-device__title">Tournez votre téléphone</p>
  <p>Dette Inside se joue à l'horizontale.</p>
</div>

<style>
  .rotate-device {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: none;
    place-content: center;
    gap: 8px;
    padding: 24px;
    background: var(--color-blue);
    color: var(--color-white);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    text-align: center;
  }

  .rotate-device__icon {
    width: 96px;
    height: 96px;
    margin: 0 auto 16px;
    background-color: currentColor;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
  }

  .rotate-device p {
    margin: 0;
  }

  .rotate-device__title {
    font-size: var(--font-size-title);
    text-transform: uppercase;
  }

  /*
   * A touch screen held upright (a desktop window that narrow keeps the game,
   * framed at 1:1). The app's minimum size gives way, so the page behind does
   * not scroll.
   */
  @media (orientation: portrait) and (pointer: coarse) {
    .rotate-device {
      display: grid;
    }

    /* `html:root` outweighs the `:root` of `global.css`, whichever loads last. */
    :global(html:root) {
      --app-min-width: 0px;
      --app-min-height: 0px;
    }
  }
</style>
