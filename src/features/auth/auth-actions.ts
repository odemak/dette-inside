import { debugLog } from '../../platform/debug'
import { authState } from './auth-state.svelte'

const accountExists = false

/** Starts the authentication flow at the step matching the session. */
export function resetAuthFlow() {
  authState.step = authState.connected ? 'success' : 'email'
}

export function sendEmail(_email: string) {
  debugLog('auth', 'email submitted')
  authState.step = 'code'
}

export function validateCode(_code: string) {
  debugLog('auth', 'code submitted')
  if (accountExists) authState.connected = true
  authState.step = accountExists ? 'success' : 'pseudo'
}

export function validatePseudo(_pseudo: string) {
  debugLog('auth', 'pseudo submitted')
  authState.step = 'success'
}
