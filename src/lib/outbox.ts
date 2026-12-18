import { db, type OutboxOrder } from './db'
import { placeOrderSafe } from './api'
import { isNetworkError } from './network'
import { addToken } from './session'
import type { CartLineInput } from './types'

const EVENT = 'outbox-changed'
const notify = () => window.dispatchEvent(new Event(EVENT))
export const OUTBOX_EVENT = EVENT

// Called once when the customer taps "Send to kitchen"
export async function queueOrder(table: number, items: CartLineInput[]): Promise<string> {
  const clientOrderId = crypto.randomUUID() // created ONCE, reused on every retry
  await db.outbox.add({
    clientOrderId,
    table,
    items,
    createdAt: Date.now(),
    status: 'pending',
  })
  notify()
  return clientOrderId
}

let flushing = false

// Sends every pending order. Safe to call often.
export async function flushOutbox(): Promise<void> {
  if (flushing || !navigator.onLine) return
  flushing = true
  try {
    const pending = await db.outbox.orderBy('createdAt').toArray()
    for (const o of pending) {
      if (o.status === 'rejected') continue
      try {
        const confirmation = await placeOrderSafe(o.table, o.items, o.clientOrderId)
        addToken(confirmation.tracking_token)
        await db.outbox.delete(o.clientOrderId) // success: discard the id
      } catch (e) {
        if (isNetworkError(e)) break // still offline, try again later
        // The server refused it (for example an item is sold out). Do not retry forever.
        await db.outbox.update(o.clientOrderId, {
          status: 'rejected',
          error: (e as Error).message,
        })
      }
    }
  } finally {
    flushing = false
    notify()
  }
}

export async function dismissOrder(clientOrderId: string) {
  await db.outbox.delete(clientOrderId)
  notify()
}

export const listOutbox = (): Promise<OutboxOrder[]> =>
  db.outbox.orderBy('createdAt').toArray()