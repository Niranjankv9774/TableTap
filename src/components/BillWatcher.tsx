import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { usePendingOrders } from '../hooks/usePendingOrders'
import { useTableOrders } from '../hooks/useTableOrders'
import { finalizeBill } from '../lib/bill'
import { getTokens } from '../lib/session'

export default function BillWatcher() {
  const { pathname } = useLocation()
  const [tokens, setTokens] = useState(getTokens())
  const { orders } = useTableOrders(tokens)
  const waiting = usePendingOrders().filter((o) => o.status === 'pending')
  const [show, setShow] = useState(false)

  useEffect(() => {
    setTokens(getTokens())
  }, [pathname])

  const allDone = orders.length > 0 && orders.every((o) => o.status === 'completed') && waiting.length === 0

  useEffect(() => {
    if (allDone) {
      finalizeBill(orders) // saves the final bill, forgets the orders
      setShow(true)
      navigator.vibrate?.(200)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone])

  if (!show || pathname === '/order/bill') return null

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl bg-gray-900 p-4 text-white shadow-2xl print:hidden">
      <p className="font-semibold">🧾 Your bill is ready</p>
      <p className="text-sm text-stone-300">View it and download a copy for your records.</p>
      <div className="mt-3 flex gap-3">
        <Link to="/order/bill" onClick={() => setShow(false)} className="flex h-11 flex-1 items-center justify-center rounded-lg bg-amber-600 font-medium">
          View bill
        </Link>
        <button onClick={() => setShow(false)} className="h-11 flex-1 rounded-lg border border-stone-500">
          Close
        </button>
      </div>
    </div>
  )
}