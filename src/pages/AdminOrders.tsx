import { useCallback, useEffect, useMemo, useState } from 'react'
import Status from '../components/Status'
import { getOrdersForDay } from '../lib/api'
import type { KitchenOrder, OrderState } from '../lib/types'

const BADGE: Record<OrderState, string> = {
  received: 'bg-blue-100 text-blue-800',
  preparing: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  completed: 'bg-stone-200 text-stone-600',
}
const STATES: OrderState[] = ['received', 'preparing', 'ready', 'completed']

function todayStr() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

export default function AdminOrders() {
  const [date, setDate] = useState(todayStr())
  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<OrderState | 'all'>('all')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setOrders(await getOrdersForDay(date))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    const sales = orders.reduce((s, o) => s + o.total_amount, 0)
    const counts = STATES.reduce(
      (acc, s) => ({ ...acc, [s]: orders.filter((o) => o.status === s).length }),
      {} as Record<OrderState, number>,
    )
    const tables = new Set(orders.map((o) => o.table_number)).size

    const qty: Record<string, number> = {}
    orders.forEach((o) => o.order_items.forEach((it) => (qty[it.item_name] = (qty[it.item_name] ?? 0) + it.quantity)))
    const top = Object.entries(qty).sort((a, b) => b[1] - a[1]).slice(0, 5)

    return { sales, counts, tables, top }
  }, [orders])

  const shown = filter === 'all' ? orders : orders.filter((o) => o.status === filter)
  const isToday = date === todayStr()

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Orders review</h1>
          <p className="text-sm text-stone-500">{isToday ? 'Today' : date}</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            max={todayStr()}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            aria-label="Choose date"
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3"
          />
          <button onClick={load} className="rounded-lg border px-3 text-sm">↻ Refresh</button>
        </div>
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Status loading={loading} error="" />

      {!loading && (
        <>
          {/* Summary */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="text-sm text-stone-500">Total orders</p>
              <p className="text-2xl font-bold">{orders.length}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="text-sm text-stone-500">Total sales</p>
              <p className="text-2xl font-bold">₹{stats.sales}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="text-sm text-stone-500">Tables served</p>
              <p className="text-2xl font-bold">{stats.tables}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <p className="text-sm text-stone-500">Avg per order</p>
              <p className="text-2xl font-bold">₹{orders.length ? Math.round(stats.sales / orders.length) : 0}</p>
            </div>
          </div>

          {stats.top.length > 0 && (
            <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
              <h2 className="font-bold">Top items</h2>
              <ol className="mt-2 space-y-1 text-sm">
                {stats.top.map(([name, q], i) => (
                  <li key={name} className="flex justify-between">
                    <span>{i + 1}. {name}</span>
                    <span className="font-semibold">{q} sold</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Filter */}
          <div className="mt-5 flex gap-2 overflow-x-auto">
            {(['all', ...STATES] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`whitespace-nowrap rounded-full border px-4 text-sm font-medium capitalize ${
                  filter === s ? 'border-amber-700 bg-amber-700 text-white' : 'border-stone-300 bg-white'
                }`}
              >
                {s === 'all' ? `All (${orders.length})` : `${s} (${stats.counts[s]})`}
              </button>
            ))}
          </div>

          {/* Orders */}
          {shown.length === 0 && <p className="mt-6 text-center text-stone-500">No orders for this selection.</p>}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {shown.map((o, n) => (
              <article key={o.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold">#{n + 1} · Table {o.table_number}</span>
                  <span className={`rounded px-2 text-sm font-medium capitalize ${BADGE[o.status]}`}>{o.status}</span>
                </div>
                <p className="text-sm text-stone-500">{clock(o.created_at)}</p>

                <ul className="mt-2 space-y-1">
                  {o.order_items.map((it, i) => (
                    <li key={i} className="text-sm">
                      <b>{it.quantity} ×</b> {it.item_name}
                      {it.selected_options.length > 0 && (
                        <span className="block text-stone-500">{it.selected_options.map((s) => s.choice).join(' · ')}</span>
                      )}
                      {it.notes && <em className="block text-stone-500">"{it.notes}"</em>}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 border-t pt-2 text-right font-semibold">₹{o.total_amount}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  )
}