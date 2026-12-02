export const storeCurrency = 'MAD'

export function formatCurrency(amount: number, currency = storeCurrency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
}
