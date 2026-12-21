import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ServiceButtons from '../components/ServiceButtons'
import { usePendingOrders } from '../hooks/usePendingOrders'
import { useTableOrders } from '../hooks/useTableOrders'
import { dismissOrder } from '../lib/outbox'
import { getTable, getTokens } from '../lib/session'
import { finalizeBill } from '../lib/bill'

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
  const outbox = usePendingOrders()
  const waiting = outbox.filter((o) => o.status === 'pending')
  const rejected = outbox.filter((o) => o.status === 'rejected')
  const [closed, setClosed] = useState(false)

  // Every order completed = staff closed the table after the bill
  const allDone = orders.length > 0 && orders.every((o) => o.status === 'completed') && outbox.length === 0

  useEffect(() => {
    if (allDone) {
     finalizeBill(orders)
      setClosed(true)
    } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone])

  if (closed) {
    return (
      <div className="p-6 text-center">
        <p className="text-5xl">🙏</p>
        <h1 className="mt-3 text-xl font-bold">Thank you for visiting!</h1>
        <p className="mt-1 text-stone-500">Your bill is settled. Scan the QR code again to order.</p>
        <Link to="/order/bill" className="mt-4 inline-block rounded-xl bg-amber-700 px-6 py-3 font-semibold text-white">🧾 View and download bill</Link>
        <Link to="/welcome" className="mt-4 inline-block underline">Back to start</Link>
      </div>
    )
  }

  const nothing = tokens.length === 0 && outbox.length === 0
  if (nothing || (loaded && orders.length === 0 && outbox.length === 0)) {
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

      {waiting.length > 0 && (
        <div role="status" className="mt-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
          ⏳ {waiting.length} order{waiting.length > 1 ? 's' : ''} saved on your phone. It will be sent to the kitchen automatically when you are back online.
        </div>
      )}

      {rejected.map((o) => (
        <div key={o.clientOrderId} role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          One order could not be placed: {o.error}
          <button onClick={() => dismissOrder(o.clientOrderId)} className="ml-2 underline">Dismiss</button>
        </div>
      ))}

      {!loaded && !error && tokens.length > 0 && <p className="mt-4 text-stone-500">Loading…</p>}
      {error && <p className="mt-3 text-sm text-stone-500">Could not refresh. Showing the last known status.</p>}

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

      {orders.length > 0 && (
        <div className="mt-4 flex justify-between rounded-2xl bg-amber-50 p-4 text-lg font-bold">
          <span>Total so far</span>
          <span>₹{grandTotal}</span>
        </div>
      )}
      {orders.length > 0 && (
      <Link to="/order/bill" className="mt-6 flex h-12 items-center justify-center rounded-xl border border-amber-700 font-semibold text-amber-800">  🧾 View bill</Link>
      )}
      <div className="mt-6"><ServiceButtons /></div>
      <Link to="/menu" className="mt-6 block text-center underline">Order more</Link>
    </div>
  )
}