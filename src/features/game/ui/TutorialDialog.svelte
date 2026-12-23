<script lang="ts">
  import Button from '../../../shared/ui/Button.svelte'
  import Dialog from '../../../shared/ui/Dialog.svelte'
  import type { Ruleset } from '../engine'
  import { tutorialDialog, type TutorialStep } from '../tutorial/tutorial'
  import { advanceTutorial } from '../tutorial/tutorial-actions'

  let { step, ruleset }: { step: TutorialStep; ruleset: Ruleset } = $props()

  const content = $derived(tutorialDialog(step, ruleset))
</script>

<!-- One dialog for the whole sequence: the backdrop stays, each step's text fades in. -->
<Dialog title={content.title} contentKey={step}>
  {#each content.paragraphs as paragraph (paragraph)}
    <p>{paragraph}</p>
  {/each}
  {#snippet actions()}
    <Button label={content.action} onclick={advanceTutorial} />
  {/snippet}
</Dialog>
