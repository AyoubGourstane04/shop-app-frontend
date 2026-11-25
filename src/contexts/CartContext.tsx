import { createContext, useEffect, useState, type ReactNode } from 'react'
import type { CartItem, CartSummary } from '../types/cart'
import type { Product } from '../types/product'
import { storeCurrency } from '../utils/formatCurrency'
import { inventoryApi } from '../api/inventory'

interface CartState {
  items: CartItem[]
  summary: CartSummary
  available: (product: Product) => number
  add: (product: Product, amount?: number) => void
  changeQuantity: (id: string, quantity: number) => void
  remove: (id: string) => void
  reconcileStock: (product: Product) => void
  clear: () => void
}

interface CartProviderProps { children: ReactNode }

export const CartContext = createContext<CartState | null>(null)

export function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([])
  const summary = items.reduce<CartSummary>((total, { product, quantity }) => ({
    currency: total.currency,
    itemCount: total.itemCount + quantity,
    subtotal: total.subtotal + product.price * quantity,
  }), { currency: storeCurrency, itemCount: 0, subtotal: 0 })

  const available = (product: Product) => Math.max(0, (product.stock ?? Infinity) -
    (items.find(item => item.product.id === product.id)?.quantity ?? 0))

  function add(product: Product, amount = 1) {
    if (product.currency !== storeCurrency || product.status !== 'PUBLISHED' || !Number.isSafeInteger(amount) || amount < 1) return
    setItems(current => {
      const existing = current.find(item => item.product.id === product.id)
      const quantity = Math.min((existing?.quantity ?? 0) + amount, product.stock ?? Infinity)
      if (quantity <= 0) return current
      return existing ? current.map(item => item === existing ? { product, quantity } : item) : [...current, { product, quantity }]
    })
  }

  function changeQuantity(id: string, amount: number) {
    if (!Number.isSafeInteger(amount) || amount < 1) return
    setItems(current => current.map(item => item.product.id === id
      ? { ...item, quantity: Math.min(amount, item.product.stock ?? Infinity) } : item))
  }

  function remove(id: string) {
    setItems(current => current.filter(item => item.product.id !== id))
  }

  function reconcileStock(product: Product) {
    setItems(current => current
      .filter(item => item.product.id !== product.id || product.stock !== 0)
      .map(item => item.product.id === product.id
        ? { product, quantity: Math.min(item.quantity, product.stock ?? Infinity) }
        : item))
  }

  useEffect(() => {
    if(!items.length) return

    const productIds = items.map(item => item.product.id)
    inventoryApi.getBatchStock(productIds).then(stockMap => {
      if(!Object.keys(stockMap).length) return

      setItems(current => current.map(item => {
        const available = stockMap[item.product.id]
        if(available === undefined) return item
        const updatedProduct = {...item.product, stock: available}

        return {
          product: updatedProduct,
          quantity: Math.min(item.quantity, available),
        }
      }).filter(item => item.quantity > 0))
    })
  }, [items.length])


  return <CartContext.Provider value={{ items, summary, available, add, changeQuantity, remove, reconcileStock, clear: () => setItems([]) }}>{children}</CartContext.Provider>
}
