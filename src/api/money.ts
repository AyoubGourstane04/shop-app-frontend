export function readAmount(value: number | string): number {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value.trim()))) {
    throw new Error('The server returned an invalid amount.')
  }
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount < 0) throw new Error('The server returned an invalid amount.')
  return amount
}

export const minorUnits = (amount: number) => Math.round(amount * 100)

