import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createServiceRequest } from '../lib/api'
import { getTable } from '../lib/session'

export default function TableWelcome() {
  const table = getTable()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const callWaiter = async () => {
    if (!table) return setMsg('Please scan the QR code on your table first.')
    setBusy(true)
    try {
      await createServiceRequest(table, 'call_waiter')
      setMsg('Waiter is on the way 👋')
    } catch {
      setMsg('Could not call the waiter. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  // No valid table saved, so ask them to scan
  if (!table) {
    return (
      <div className="p-6 text-center">
        <p className="text-4xl">📷</p>
        <p className="mt-2 font-semibold">Please scan the QR code on your table</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl">☕</p>
      <h1 className="mt-3 text-2xl font-bold text-stone-800">Welcome to TableTap</h1>
      <p className="mt-1 rounded-full bg-amber-100 px-4 py-1 font-medium text-amber-800">Table {table}</p>

      <div className="mt-8 w-full max-w-xs space-y-3">
        <Link
          to="/menu"
          className="flex h-14 items-center justify-center rounded-xl bg-amber-700 text-lg font-semibold text-white"
        >
          🍽️ Browse menu
        </Link>
        <button
          onClick={callWaiter}
          disabled={busy}
          className="h-14 w-full rounded-xl border-2 border-amber-700 text-lg font-semibold text-amber-800 disabled:opacity-50"
        >
          🔔 Call waiter
        </button>
      </div>

      {msg && <p role="status" className="mt-4 text-sm text-green-700">{msg}</p>}
    </div>
  )
}