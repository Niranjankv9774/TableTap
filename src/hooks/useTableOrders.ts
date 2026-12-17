import { useEffect, useState } from 'react'
import { getOrderStatus } from '../lib/api'
import type { OrderStatus } from '../lib/types'

export function useTableOrders(tokens: string[]) {
  const [orders, setOrders] = useState<OrderStatus[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const key = tokens.join(',')

  useEffect(() => {
    if (!key) {
      setOrders([])
      setLoaded(true)
      return
    }
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    async function poll() {
      try {
        const results = await Promise.all(key.split(',').map((t) => getOrderStatus(t)))
        if (stopped) return
        setOrders(
          results
            .filter((r): r is OrderStatus => r !== null)
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
        )
        setError(null)
        setLoaded(true)
      } catch (e) {
        if (!stopped) setError((e as Error).message)
      }
      if (!stopped) timer = setTimeout(poll, 4000)
    }

    poll()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [key])

  return { orders, error, loaded }
}