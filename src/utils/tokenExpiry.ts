export function readExpiry(token: string): number | undefined {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload)) as { exp?: number }
    if (typeof exp === 'number' && Number.isFinite(exp)) return exp * 1000
  } catch { /* The server verifies malformed tokens. */ }
}

