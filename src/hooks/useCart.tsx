import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export interface CartLine {
  key: string
  menu_item_id: string
  name: string
  unitPrice: number // display only, the server recalculates
  quantity: number
  choice_ids: string[]
  optionLabels: string[]
  notes: string
}

interface CartCtx {
  lines: CartLine[]
  count: number
  total: number
  add: (line: Omit<CartLine, 'key'>) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
}

const Ctx = createContext<CartCtx>(null!)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('cart') ?? '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(lines))
  }, [lines])

  const add: CartCtx['add'] = (line) => {
    const key = [line.menu_item_id, [...line.choice_ids].sort().join(','), line.notes.trim()].join('|')
    setLines((prev) => {
      const found = prev.find((l) => l.key === key)
      if (found) return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + line.quantity } : l))
      return [...prev, { ...line, key }]
    })
  }

  const setQty = (key: string, qty: number) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: qty } : l)).filter((l) => l.quantity > 0))

  const remove = (key: string) => setLines((prev) => prev.filter((l) => l.key !== key))
  const clear = () => setLines([])

  const count = lines.reduce((n, l) => n + l.quantity, 0)
  const total = lines.reduce((n, l) => n + l.quantity * l.unitPrice, 0)

  return <Ctx.Provider value={{ lines, count, total, add, setQty, remove, clear }}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(Ctx)