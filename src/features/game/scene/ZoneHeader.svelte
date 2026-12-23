<script lang="ts">
  import Button from '../../../shared/ui/Button.svelte'
  import type { ZoneId } from '../engine'
  import { zoneNames } from '../zone-help'

  /** A zone's name and its help button, shown only while zone help is on. */
  let {
    zone,
    onHelp,
  }: {
    zone: ZoneId
    /** Set while zone help is on: the name and its "?" button show. */
    onHelp?: () => void
  } = $props()
</script>

<div class="zone-header">
  {#if onHelp}
    <span class="zone-header__name zone-header__muted">{zoneNames[zone]}</span>
    <span class="zone-header__help">
      <Button
        label="?"
        size="small"
        color="secondary"
        isRound
        onclick={onHelp}
        ariaLabel={`Aide : ${zoneNames[zone]}`}
      />
    </span>
  {/if}
</div>

<style>
  /* The grey-brown of the cards' "Mds €". */
  .zone-header {
    display: flex;
    gap: 6px;
    align-items: center;
    color: #3d3535;
    font-family: var(--font-letters);
    font-size: 15px;
    line-height: 18px;
    text-transform: uppercase;
    white-space: nowrap;
  }

  /* The name stays discreet; the help button keeps its full opacity. */
  .zone-header__muted {
    opacity: 0.3;
  }

  .zone-header__help {
    --button-small: 13px;
    --button-height: 20px;
  }
</style>
