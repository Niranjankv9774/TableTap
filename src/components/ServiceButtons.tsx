import { useState } from 'react'
import { createServiceRequest } from '../lib/api'
import { getTable } from '../lib/session'

export default function ServiceButtons() {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const request = async (type: 'call_waiter' | 'request_bill') => {
    const table = getTable()
    if (!table) return setMsg('Please scan the QR code on your table first.')
    setBusy(true)
    try {
      await createServiceRequest(table, type)
      setMsg(type === 'call_waiter' ? 'Waiter is on the way 👋' : 'Bill requested 🧾')
    } catch {
      setMsg('Could not send the request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex gap-3">
        <button disabled={busy} onClick={() => request('call_waiter')} className="h-12 flex-1 rounded-xl border border-amber-700 font-medium text-amber-800 disabled:opacity-50">
          🔔 Call waiter
        </button>
        <button disabled={busy} onClick={() => request('request_bill')} className="h-12 flex-1 rounded-xl border border-amber-700 font-medium text-amber-800 disabled:opacity-50">
          🧾 Request bill
        </button>
      </div>
      {msg && <p role="status" className="mt-2 text-center text-sm text-green-700">{msg}</p>}
    </div>
  )
}