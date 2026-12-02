const prefix = 'form-field-checkout:'

export function readRecovery(identity: string): string | null | undefined {
  try { return sessionStorage.getItem(prefix + identity) } catch { return undefined }
}

export function markRecovery(identity: string, reference = '') {
  sessionStorage.setItem(prefix + identity, reference)
}

export function clearRecovery(identity: string) {
  try { sessionStorage.removeItem(prefix + identity) } catch { /* The order result remains authoritative. */ }
}
