<script lang="ts">
  import { rankingsState, type RankingTab } from '../rankings-state.svelte'
  import Button from '../../../shared/ui/Button.svelte'

  const tabs: RankingTab[] = ['daily', 'best', 'total']
</script>

<h2>Rankings</h2>
<nav class="modal-tabs" aria-label="Ranking tabs">
  {#each tabs as tab (tab)}
    <Button
      label={tab}
      size="small"
      color="secondary"
      isToggable
      pressed={rankingsState.activeTab === tab}
      onclick={() => (rankingsState.activeTab = tab)}
    />
  {/each}
</nav>
<p>{rankingsState.activeTab} ranking</p>
