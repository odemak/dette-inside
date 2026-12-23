export type AuthStep = 'email' | 'code' | 'pseudo' | 'success'

export const authState = $state({
  connected: false,
  step: 'email' as AuthStep,
})
