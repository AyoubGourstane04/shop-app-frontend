import { createContext, useEffect, useState, type ReactNode } from 'react'
import type { CartItem, CartSummary } from '../types/cart'
import type { Product } from '../types/product'
import { storeCurrency } from '../utils/formatCurrency'
import { inventoryApi } from '../api/inventory'

interface CartState {
  stockCheckError: boolean
  items: CartItem[]
  summary: CartSummary
  available: (product: Product) => number
  add: (product: Product, amount?: number) => void
  changeQuantity: (id: string, quantity: number) => void
  remove: (id: string) => void
  refreshStock: () => void
  clear: () => void
}

interface CartProviderProps { children: ReactNode }

export const CartContext = createContext<CartState | null>(null)

export function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([])
  const [stockRevision, setStockRevision] = useState(0)
  const [stockCheckError, setStockCheckError] = useState(false)
  const summary = items.reduce<CartSummary>((total, { product, quantity }) => ({
    currency: total.currency,
    itemCount: total.itemCount + quantity,
    subtotal: total.subtotal + product.price * quantity,
  }), { currency: items[0]?.product.currency ?? storeCurrency, itemCount: 0, subtotal: 0 })

  function available(product: Product) {
    if ((items.length > 0 && product.currency !== summary.currency) || product.status !== 'PUBLISHED' || product.stock === undefined) return 0
    const existing = items.find(item => item.product.id === product.id)
    const stock = Math.min(product.stock, existing?.product.stock ?? product.stock)
    return Math.max(0, stock - (existing?.quantity ?? 0))
  }

  function add(product: Product, amount = 1) {
    if (product.status !== 'PUBLISHED' || !Number.isSafeInteger(amount) || amount < 1) return
    setItems(current => {
      if (current.length && product.currency !== current[0].product.currency) return current
      const existing = current.find(item => item.product.id === product.id)
      const stock = Math.min(product.stock ?? 0, existing?.product.stock ?? Infinity)
      const quantity = Math.min((existing?.quantity ?? 0) + amount, stock)
      if (quantity <= (existing?.quantity ?? 0)) return current
      return existing ? current.map(item => item === existing ? { product: { ...product, stock }, quantity } : item) : [...current, { product, quantity }]
    })
  }

  function changeQuantity(id: string, amount: number) {
    if (!Number.isSafeInteger(amount) || amount < 1) return
    setItems(current => current.map(item => item.product.id === id
      ? { ...item, quantity: Math.min(amount, item.product.stock ?? item.quantity) } : item))
  }

  function remove(id: string) {
    setItems(current => current.filter(item => item.product.id !== id))
  }

  const snapshot = JSON.stringify(items.map(({ product, quantity }) => [product.id, quantity]))

  useEffect(() => {
    const lines: [string, number][] = JSON.parse(snapshot)
    setStockCheckError(false)
    if (!lines.length) return

    let active = true
    inventoryApi.getBatchStock(lines.map(([id]) => id)).then(stock => {
      if (!active) return

      setStockCheckError(lines.some(([id]) => stock[id] === undefined))
      setItems(current => {
        if (current.length !== lines.length || current.some((item, index) =>
          item.product.id !== lines[index][0] || item.quantity !== lines[index][1])) return current

        const reconciled = current.map(item => {
          const available = stock[item.product.id]
          if (available === undefined || available === item.product.stock) return item
          return {
            product: { ...item.product, stock: available },
            quantity: Math.min(item.quantity, available),
          }
        }).filter(item => item.quantity > 0)

        return reconciled.length === current.length && reconciled.every((item, index) => item === current[index])
          ? current
          : reconciled
      })
    }).catch(() => { if (active) setStockCheckError(true) })

    return () => { active = false }
  }, [snapshot, stockRevision])

  return <CartContext.Provider value={{ stockCheckError, items, summary, available, add, changeQuantity, remove, refreshStock: () => setStockRevision(value => value + 1), clear: () => setItems([]) }}>{children}</CartContext.Provider>
}
