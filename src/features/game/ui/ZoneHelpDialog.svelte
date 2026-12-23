<script lang="ts">
  import Button from '../../../shared/ui/Button.svelte'
  import Dialog from '../../../shared/ui/Dialog.svelte'
  import type { Ruleset, ZoneId } from '../engine'
  import { closeZoneHelp } from '../play-actions'
  import { zoneHelp, zoneNames } from '../zone-help'

  let { zone, ruleset }: { zone: ZoneId; ruleset: Ruleset } = $props()
</script>

<Dialog title={zoneNames[zone]}>
  {#each zoneHelp(zone, ruleset) as paragraph (paragraph)}
    <p>{paragraph}</p>
  {/each}
  {#snippet actions()}
    <Button label="Compris" onclick={closeZoneHelp} />
  {/snippet}
</Dialog>
