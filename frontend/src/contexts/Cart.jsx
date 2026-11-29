import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './Auth'

const Cart = createContext(null)
export const useCart = () => useContext(Cart)
export function CartProvider({ children }) {
  const { session } = useAuth()
  const key = 'quickbite.cart.' + (session?.email || 'guest')
  return <CartSession key={key} storageKey={key}>{children}</CartSession>
}

function CartSession({ storageKey, children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey))
      return Array.isArray(saved) ? saved : []
    } catch { return [] }
  })
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(items)) }, [items, storageKey])
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  function change(id, delta) {
    setItems(current => current.map(item => item.id === id ? { ...item, quantity: item.quantity + delta } : item).filter(item => item.quantity > 0))
  }
  function add(item) {
    setItems(current => {
      if (current.length && current[0].restaurantId !== item.restaurantId) return current
      if (current.some(line => line.id === item.id)) {
        return current.map(line => line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line)
      }
      return [...current, { id: item.id, restaurantId: item.restaurantId, name: item.name, price: item.price, quantity: 1 }]
    })
  }
  return <Cart.Provider value={{ items, count, add, change, clear: () => setItems([]), remove: id => setItems(current => current.filter(item => item.id !== id)) }}>{children}</Cart.Provider>
}
