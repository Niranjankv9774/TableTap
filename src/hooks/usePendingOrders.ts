import { useEffect, useState } from 'react'
import type { OutboxOrder } from '../lib/db'
import { listOutbox, OUTBOX_EVENT } from '../lib/outbox'

export function usePendingOrders() {
  const [orders, setOrders] = useState<OutboxOrder[]>([])

  useEffect(() => {
    const load = () => listOutbox().then(setOrders).catch(() => {})
    load()
    window.addEventListener(OUTBOX_EVENT, load)
    return () => window.removeEventListener(OUTBOX_EVENT, load)
  }, [])

  return orders
}