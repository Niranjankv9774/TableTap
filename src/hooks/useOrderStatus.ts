import { useEffect, useState } from 'react'
import { getOrderStatus } from '../lib/api'
import type { OrderStatus } from '../lib/types'

export function useOrderStatus(trackingToken: string | null) {
  const [order, setOrder] = useState<OrderStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!trackingToken) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    async function poll() {
      try {
        const result = await getOrderStatus(trackingToken as string)
        if (stopped) return
        if (result === null) {
          setNotFound(true) // wrong or expired token: stop polling
          return
        }
        setOrder(result)
        setError(null)
       if (result.status === 'ready') return // finished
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
  }, [trackingToken])

  return { order, error, notFound }
}