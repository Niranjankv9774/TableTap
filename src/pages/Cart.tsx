import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { placeOrderSafe } from '../lib/api'
import { addToken, getTable } from '../lib/session'

function friendly(e: unknown): string {
  if (!navigator.onLine) return "You're offline. Please reconnect and try again."
  const msg = e instanceof Error ? e.message.toLowerCase() : ''
  if (msg.includes('table')) return 'Table number is not valid. Please scan the QR code on your table again.'
  if (msg.includes('available') || msg.includes('sold')) return 'One of your items is no longer available. Please remove it and try again.'
  return 'We could not send your order. Please try again in a moment.'
}

export default function Cart() {
  const { lines, total, setQty, remove, clear } = useCart()
  const navigate = useNavigate()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const table = getTable()

  // One id per cart screen: retries and double taps reuse it, so no duplicate orders
  const clientOrderId = useRef(crypto.randomUUID())

  const send = async () => {
    if (sending) return
    if (!table) return setError('Please scan the QR code on your table first.')
    setSending(true)
    setError('')
    try {
      const order = await placeOrderSafe(
        table,
        lines.map((l) => ({
          menu_item_id: l.menu_item_id,
          quantity: l.quantity,
          choice_ids: l.choice_ids,
          notes: l.notes || undefined,
        })),
        clientOrderId.current,
      )
      addToken(order.tracking_token)
      clear()
      navigate('/order/status')
    } catch (e) {
      setError(friendly(e))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="p-4 pb-40">
      <Link to="/menu" className="text-sm underline">← Keep browsing</Link>
      <h1 className="mt-2 text-xl font-bold">Your cart</h1>

      {lines.length === 0 && (
        <div className="py-12 text-center text-stone-500">
          <p className="text-4xl">🛒</p>
          <p className="mt-2">Your cart is empty.</p>
          <Link to="/order/status" className="mt-3 inline-block underline">View my orders</Link>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {lines.map((l) => (
          <li key={l.key} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
            <div className="flex justify-between gap-2">
              <span className="font-semibold">{l.name}</span>
              <span className="font-semibold">₹{l.unitPrice * l.quantity}</span>
            </div>
            {l.optionLabels.length > 0 && <p className="text-sm text-stone-500">{l.optionLabels.join(' · ')}</p>}
            {l.notes && <p className="text-sm italic text-stone-500">"{l.notes}"</p>}

            <div className="mt-2 flex items-center gap-3">
              <button aria-label="Decrease" onClick={() => setQty(l.key, l.quantity - 1)} className="h-11 w-11 rounded-full border text-xl">−</button>
              <span className="w-6 text-center">{l.quantity}</span>
              <button aria-label="Increase" onClick={() => setQty(l.key, l.quantity + 1)} className="h-11 w-11 rounded-full border text-xl">+</button>
              <button onClick={() => remove(l.key)} className="ml-auto text-sm text-red-600 underline">Remove</button>
            </div>
          </li>
        ))}
      </ul>

      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white p-4">
          <div className="mx-auto max-w-xl">
            <div className="mb-2 flex justify-between text-sm text-stone-600">
              <span>Table {table ?? '?'}</span>
              <span>Total: <b>₹{total}</b></span>
            </div>
            {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
            <button
              onClick={send}
              disabled={sending}
              className="h-14 w-full rounded-xl bg-amber-700 font-semibold text-white disabled:opacity-60"
            >
              {sending ? 'Sending…' : 'Send to kitchen'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}