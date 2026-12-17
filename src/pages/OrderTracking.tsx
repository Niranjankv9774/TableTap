import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ServiceButtons from '../components/ServiceButtons'
import { useTableOrders } from '../hooks/useTableOrders'
import { clearSession, getTable, getTokens } from '../lib/session'

const STEPS = ['received', 'preparing', 'ready']
const BADGE: Record<string, string> = {
  received: 'bg-blue-100 text-blue-800',
  preparing: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  completed: 'bg-stone-200 text-stone-600',
}

export default function OrderTracking() {
  const tokens = getTokens()
  const { orders, error, loaded } = useTableOrders(tokens)
  const [closed, setClosed] = useState(false)

  // Every order completed = staff closed the table after the bill
  const allDone = orders.length > 0 && orders.every((o) => o.status === 'completed')

  useEffect(() => {
    if (allDone) {
      clearSession()
      setClosed(true)
    }
  }, [allDone])

  if (closed) {
    return (
      <div className="p-6 text-center">
        <p className="text-5xl">🙏</p>
        <h1 className="mt-3 text-xl font-bold">Thank you for visiting!</h1>
        <p className="mt-1 text-stone-500">Your bill is settled. Scan the QR code again to order.</p>
        <Link to="/welcome" className="mt-4 inline-block underline">Back to start</Link>
      </div>
    )
  }

  if (tokens.length === 0 || (loaded && orders.length === 0)) {
    return (
      <div className="p-6 text-center text-stone-500">
        <p className="text-4xl">🍽️</p>
        <p className="mt-2">You have no orders yet.</p>
        <Link to="/menu" className="mt-3 inline-block underline">Browse the menu</Link>
      </div>
    )
  }

  const grandTotal = orders.reduce((sum, o) => sum + o.total_amount, 0)

  return (
    <div className="p-4 pb-8">
      <h1 className="text-xl font-bold">Your orders</h1>
      <p className="text-sm text-stone-500">Table {getTable() ?? orders[0]?.table_number}</p>
      {!loaded && !error && <p className="mt-4 text-stone-500">Loading…</p>}
      {error && <p className="mt-3 text-sm text-red-600">Could not refresh: {error}</p>}

      <div className="mt-4 space-y-4">
        {orders.map((o, n) => {
          const step = STEPS.indexOf(o.status === 'completed' ? 'ready' : o.status)
          return (
            <section key={o.order_id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
              <div className="flex items-center justify-between">
                <span className="font-bold">Order {n + 1}</span>
                <span className={`rounded px-2 text-sm font-medium capitalize ${BADGE[o.status]}`}>{o.status}</span>
              </div>

              <ol className="mt-3 flex gap-1">
                {STEPS.map((s, i) => (
                  <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-green-600' : 'bg-stone-200'}`} />
                ))}
              </ol>
              {o.status === 'ready' && <p className="mt-2 text-sm font-medium text-green-700">Ready! 🎉</p>}

              <ul className="mt-3 space-y-2">
                {o.items.map((it, i) => (
                  <li key={i}>
                    <b>{it.quantity} ×</b> {it.item_name}
                    {it.selected_options.length > 0 && (
                      <span className="block text-sm text-stone-500">{it.selected_options.map((s) => s.choice).join(' · ')}</span>
                    )}
                    {it.notes && <em className="block text-sm text-stone-500">"{it.notes}"</em>}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-right text-sm font-semibold">₹{o.total_amount}</p>
            </section>
          )
        })}
      </div>

      <div className="mt-4 flex justify-between rounded-2xl bg-amber-50 p-4 text-lg font-bold">
        <span>Total so far</span>
        <span>₹{grandTotal}</span>
      </div>

      <div className="mt-6"><ServiceButtons /></div>
      <Link to="/menu" className="mt-6 block text-center underline">Order more</Link>
    </div>
  )
}