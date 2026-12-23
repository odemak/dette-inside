<!-- Shown while the boot tasks run (`app/boot.ts`), before the shell. -->
<script lang="ts">
  import logoDetteInside from '../../assets/images/logo-dette-inside.svg'
</script>

<div class="loading-screen">
  <img class="loading-screen__logo" src={logoDetteInside} alt="Dette Inside" />
  <p>Chargement…</p>
</div>

<style>
  .loading-screen {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    gap: 16px;
    background: var(--color-white);
    color: var(--color-blue);
    font-family: var(--font-letters);
    font-size: var(--font-size-text);
    text-align: center;
  }

  .loading-screen__logo {
    width: 200px;
    max-width: 50vw;
  }

  .loading-screen p {
    margin: 0;
  }
</style>
