export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export const validPassword = (value: string) => value.length >= 6
export const validOptionalPhone = (value: string) => !value.trim() ||
  (/^\+?[\d ().-]+$/.test(value.trim()) && /^\d{7,15}$/.test(value.replace(/\D/g, '')))
export const passwordHint = 'Use at least 6 characters.'
