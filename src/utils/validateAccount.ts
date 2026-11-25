export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export const validPassword = (value: string) => value.length >= 8 && /[a-z]/i.test(value) && /\d/.test(value)
export const validOptionalPhone = (value: string) => !value.trim() ||
  (/^\+?[\d ().-]+$/.test(value.trim()) && /^\d{7,15}$/.test(value.replace(/\D/g, '')))
export const passwordHint = 'Use at least 8 characters, including a letter and a number.'
export const mockDelay = () => new Promise<void>(resolve => window.setTimeout(resolve, 450))
