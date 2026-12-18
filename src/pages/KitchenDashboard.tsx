import { useCallback, useEffect, useRef, useState } from 'react'
import { buildKitchenBill, printBill } from '../lib/bill'
import {
  closeTable,
  completeRequest,
  getAllOrders,
  getPendingRequests,
  subscribeToKitchen,
  updateOrderStatus,
} from '../lib/api'
import type { KitchenOrder, OrderState, ServiceRequest } from '../lib/types'

// Staff move an order up to "ready". "completed" is set only by closing the table.
const NEXT: Record<OrderState, OrderState | null> = {
  received: 'preparing',
  preparing: 'ready',
  ready: null,
  completed: null,
}
const LABEL: Record<OrderState, string> = {
  received: 'Mark preparing',
  preparing: 'Mark ready',
  ready: 'Ready ✓',
  completed: 'Completed ✓',
}
const BADGE: Record<OrderState, string> = {
  received: 'bg-blue-100 text-blue-800',
  preparing: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  completed: 'bg-stone-200 text-stone-600',
}
// Lower number = more urgent
const RANK: Record<OrderState, number> = { received: 0, preparing: 1, ready: 2, completed: 3 }

const time = (iso: string) => new Date(iso).getTime()

function minutesAgo(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - time(iso)) / 60000))
  return m < 1 ? 'just now' : `${m} min ago`
}

function beep(ctx: AudioContext) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.connect(g)
  g.connect(ctx.destination)
  o.frequency.value = 880
  g.gain.value = 0.2
  o.start()
  o.stop(ctx.currentTime + 0.35)
}

function friendlyError(e: unknown) {
  const msg = (e as Error).message ?? ''
  if (msg === 'NOT_READY')
    return 'Some orders for this table are not ready yet. Mark them ready before closing the bill.'
  if (msg.includes('menu_items_name_unique')) return 'An item with this name already exists.'
  if (msg.includes('menu_items_price_positive')) return 'Price must be greater than ₹0.'
  return msg || 'Something went wrong'
}

interface Toast { id: number; text: string }
interface TableMsg { table: number; text: string }

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<KitchenOrder[]>([])
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [error, setError] = useState('')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [soundOn, setSoundOn] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [tableMsg, setTableMsg] = useState<TableMsg | null>(null)

  const audio = useRef<AudioContext | null>(null)
  const seenOrders = useRef<Set<string> | null>(null)
  const seenRequests = useRef<Set<string> | null>(null)

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 8000)
    if (audio.current) beep(audio.current)
    navigator.vibrate?.(200)
  }, [])

  const load = useCallback(() => {
    return Promise.all([getAllOrders(), getPendingRequests()])
      .then(([o, r]) => {
        if (seenOrders.current) {
          o.filter((x) => !seenOrders.current!.has(x.id)).forEach((x) =>
            notify(`🆕 New order · Table ${x.table_number}`),
          )
        }
        seenOrders.current = new Set(o.map((x) => x.id))

        if (seenRequests.current) {
          r.filter((x) => !seenRequests.current!.has(x.id)).forEach((x) =>
            notify(`${x.request_type === 'call_waiter' ? '🔔 Waiter called' : '🧾 Bill requested'} · Table ${x.table_number}`),
          )
        }
        seenRequests.current = new Set(r.map((x) => x.id))

        setOrders(o)
        setRequests(r)
        setError('')
      })
      .catch((e) => setError(friendlyError(e)))
  }, [notify])

  useEffect(() => {
    load()
    const poll = setInterval(load, 8000)
    const stop = subscribeToKitchen(load)
    return () => {
      clearInterval(poll)
      stop()
    }
  }, [load])

  const enableSound = () => {
    audio.current = new AudioContext()
    beep(audio.current)
    setSoundOn(true)
  }

  const showTableMsg = (table: number, text: string) => {
    setTableMsg({ table, text })
    setTimeout(() => setTableMsg((m) => (m && m.table === table ? null : m)), 7000)
  }

  const move = async (id: string, status: OrderState) => {
    if (busyId) return
    setBusyId(id)
    try {
      await updateOrderStatus(id, status)
      setError('')
      await load()
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusyId(null)
    }
  }

  // Clears a waiter / bill notification only. It never touches orders.
  const acknowledge = async (id: string) => {
    try {
      await completeRequest(id)
      await load()
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  // One action: print the bill, then close the table
  const printAndClose = async (table: number, list: KitchenOrder[]) => {
    const notReady = list.filter((o) => o.status !== 'ready')
    if (notReady.length > 0) {
      showTableMsg(
        table,
        `Cannot close Table ${table}: ${notReady.length} order${notReady.length > 1 ? 's are' : ' is'} not ready yet. Mark all orders ready first.`,
      )
      return
    }

    // Build the bill BEFORE closing, because closed orders leave the table list
    const bill = buildKitchenBill(table, list, true)
    if (!bill) return

    if (!confirm(`Print the bill and close Table ${table}?`)) return

    try {
      await closeTable(table)
      await Promise.all(
        requests
          .filter((r) => r.table_number === table && r.request_type === 'request_bill')
          .map((r) => completeRequest(r.id)),
      )
      printBill(bill)
      setTableMsg(null)
      await load()
    } catch (e) {
      showTableMsg(table, friendlyError(e))
    }
  }

  // Group by table: open tables first (most urgent on top), finished orders at the bottom
  const openOrders = orders.filter((o) => o.status !== 'completed')
  const completedOrders = orders
    .filter((o) => o.status === 'completed')
    .sort((a, b) => time(b.updated_at) - time(a.updated_at))

  const tables = Object.entries(
    openOrders.reduce<Record<number, KitchenOrder[]>>((acc, o) => {
      ;(acc[o.table_number] ??= []).push(o)
      return acc
    }, {}),
  )
    .map(([table, list]) => ({
      table: Number(table),
      orders: [...list].sort((a, b) => RANK[a.status] - RANK[b.status] || time(a.created_at) - time(b.created_at)),
    }))
    .sort(
      (a, b) =>
        RANK[a.orders[0].status] - RANK[b.orders[0].status] ||
        time(a.orders[0].created_at) - time(b.orders[0].created_at),
    )

  const waiting = openOrders.filter((o) => o.status === 'received').length

  const billTables = new Set(requests.filter((r) => r.request_type === 'request_bill').map((r) => r.table_number))

  // Short status line for a bill request, so staff know what to do next
  const billHint = (table: number) => {
    const open = openOrders.filter((o) => o.table_number === table)
    if (open.length === 0) return 'No open orders for this table.'
    const notReady = open.filter((o) => o.status !== 'ready').length
    return notReady === 0 ? '' : `${notReady} order${notReady > 1 ? 's' : ''} still not ready.`
  }

  return (
    <div>
      <div className="fixed inset-x-4 top-4 z-50 space-y-2 sm:left-auto sm:w-96">
        {toasts.map((t) => (
          <div key={t.id} role="alert" className="rounded-xl bg-gray-900 p-4 font-medium text-white shadow-lg">
            {t.text}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">
          Orders <span className="text-base font-normal text-stone-500">({waiting} waiting)</span>
        </h1>
        <button onClick={enableSound} disabled={soundOn} className="rounded-lg border px-3 text-sm disabled:text-green-700">
          {soundOn ? '🔊 Sound on' : '🔇 Enable sound'}
        </button>
      </div>

      {error && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {requests.length > 0 && (
        <section className="mt-4 space-y-2">
          <h2 className="font-bold">Table requests</h2>
          {requests.map((r) => {
            const isBill = r.request_type === 'request_bill'
            return (
              <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-100 p-3">
                <div>
                  <p className="font-medium">
                    {isBill ? '🧾 Bill requested' : '🔔 Call waiter'} · Table {r.table_number}
                    <span className="ml-2 text-sm font-normal text-stone-600">{minutesAgo(r.created_at)}</span>
                  </p>
                  {isBill && <p className="text-sm text-stone-700">{billHint(r.table_number)}</p>}
                </div>
                <button
                  onClick={() => acknowledge(r.id)}
                  className="shrink-0 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white"
                >
                  {isBill ? 'Marked' : 'Done'}
                </button>
              </div>
            )
          })}
        </section>
      )}

      {openOrders.length === 0 && !error && <p className="mt-6 text-stone-500">No open orders.</p>}

      {/* One section per table */}
      <div className="mt-4 space-y-5">
        {tables.map(({ table, orders: list }) => {
          const readyCount = list.filter((o) => o.status === 'ready').length
          const allReady = readyCount === list.length
          const wantsBill = billTables.has(table)
          return (
            <section
              key={table}
              className={`rounded-2xl p-3 ring-1 ${wantsBill ? 'bg-amber-50 ring-amber-400' : 'bg-stone-100 ring-stone-200'}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">
                  Table {table}
                  {wantsBill && <span className="ml-2 rounded bg-amber-200 px-2 text-sm font-medium text-amber-900">🧾 Bill requested</span>}
                </h2>
                <span className="text-sm text-stone-600">
                  {readyCount}/{list.length} ready
                </span>
              </div>

              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {list.map((o) => {
                  const next = NEXT[o.status]
                  return (
                    <div key={o.id} className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
                      <div className="flex items-center justify-between">
                        <span className={`rounded px-2 text-sm font-medium capitalize ${BADGE[o.status]}`}>{o.status}</span>
                        <span className="text-sm text-stone-500">{minutesAgo(o.created_at)}</span>
                      </div>

                      <ul className="mt-2 space-y-2">
                        {o.order_items.map((it, i) => (
                          <li key={i}>
                            <b>{it.quantity} ×</b> {it.item_name}
                            {it.selected_options.length > 0 && (
                              <span className="block text-sm text-stone-600">{it.selected_options.map((s) => s.choice).join(' · ')}</span>
                            )}
                            {it.notes && <em className="block text-sm text-stone-500">Note: {it.notes}</em>}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-right text-sm font-semibold">₹{o.total_amount}</p>

                      <button
                        onClick={() => next && move(o.id, next)}
                        disabled={!next || busyId === o.id}
                        className="mt-2 h-11 w-full rounded-lg bg-gray-900 font-medium text-white disabled:bg-stone-300 disabled:text-stone-600"
                      >
                        {busyId === o.id ? 'Saving…' : LABEL[o.status]}
                      </button>
                    </div>
                  )
                })}
              </div>

              {/* One button: print the bill and close the table */}
              <button
                onClick={() => printAndClose(table, list)}
                className={`mt-3 h-12 w-full rounded-xl font-semibold text-white ${allReady ? 'bg-green-700' : 'bg-green-700/50'}`}
              >
                🖨 Print bill & close table {table}
              </button>
              {tableMsg?.table === table && (
                <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{tableMsg.text}</p>
              )}
            </section>
          )
        })}
      </div>

      {/* Finished orders at the very bottom */}
      {completedOrders.length > 0 && (
        <section className="mt-8">
          <h2 className="font-bold text-stone-600">Completed ({completedOrders.length})</h2>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {completedOrders.map((o) => (
              <div key={o.id} className="rounded-xl bg-white p-3 opacity-60 ring-1 ring-stone-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Table {o.table_number}</span>
                  <span className={`rounded px-2 text-sm font-medium capitalize ${BADGE.completed}`}>completed</span>
                </div>
                <ul className="mt-1 text-sm">
                  {o.order_items.map((it, i) => (
                    <li key={i}>{it.quantity} × {it.item_name}</li>
                  ))}
                </ul>
                <p className="mt-1 text-right text-sm font-semibold">₹{o.total_amount}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}