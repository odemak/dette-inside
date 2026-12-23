<script lang="ts">
  import { authState } from '../auth-state.svelte'
  import { sendEmail, validateCode, validatePseudo } from '../auth-actions'
  import Button from '../../../shared/ui/Button.svelte'

  let email = ''
  let code = ''
  let pseudo = ''
</script>

<h2>Authentication</h2>

{#if authState.connected || authState.step === 'success'}
  <p>{authState.connected ? 'You are connected.' : 'Your account has been created.'}</p>
{:else if authState.step === 'email'}
  <p>Enter your email</p>
  <input bind:value={email} type="email" />
  <Button label="Send" size="small" onclick={() => sendEmail(email)} />
{:else if authState.step === 'code'}
  <p>Enter the received code</p>
  <input bind:value={code} />
  <Button label="Validate" size="small" onclick={() => validateCode(code)} />
{:else}
  <p>Choose a username</p>
  <input bind:value={pseudo} />
  <Button label="Validate" size="small" onclick={() => validatePseudo(pseudo)} />
{/if}
