import { useCallback, useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Status from '../components/Status'
import { addTables, getTables } from '../lib/api'

export default function AdminQr() {
  const [tables, setTables] = useState<number[]>([])
  const [count, setCount] = useState('1')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    try {
      setTables(await getTables())
      setError('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const last = tables.length ? Math.max(...tables) : 0

  const generate = async () => {
    const n = Number(count)
    if (!Number.isInteger(n) || n < 1 || n > 50) {
      return setError('Enter a number from 1 to 50.')
    }
    setBusy(true)
    setError('')
    setMsg('')
    try {
      const fresh = Array.from({ length: n }, (_, i) => last + 1 + i)
      await addTables(fresh)
      await load()
      setMsg(`Added table${n > 1 ? 's' : ''} ${fresh[0]}${n > 1 ? ` to ${fresh[n - 1]}` : ''}.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="print:hidden">
        <h1 className="text-xl font-bold">Table QR codes</h1>
        <p className="text-sm text-stone-500">{tables.length} tables · last is Table {last || '—'}</p>

        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
          <label className="text-sm font-medium">
            How many new tables?
            <input
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="mt-1 block min-h-11 w-32 rounded-lg border border-gray-300 px-3"
            />
          </label>
          <button
            onClick={generate}
            disabled={busy}
            className="h-11 rounded-lg bg-amber-700 px-4 font-medium text-white disabled:opacity-60"
          >
            {busy ? 'Adding…' : `Generate from Table ${last + 1}`}
          </button>
          <button
            onClick={() => window.print()}
            disabled={tables.length === 0}
            className="h-11 rounded-lg border px-4 font-medium disabled:opacity-50"
          >
            🖨 Print all
          </button>
        </div>

        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {msg && <p role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{msg}</p>}
        <Status loading={loading} error="" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-3">
        {tables.map((n) => (
          <div key={n} className="break-inside-avoid rounded-2xl bg-white p-4 text-center ring-1 ring-stone-200">
            <QRCodeSVG value={`${window.location.origin}/t/${n}`} size={140} className="mx-auto" />
            <p className="mt-2 text-lg font-bold">Table {n}</p>
            <p className="text-xs text-stone-500">Scan to order</p>
          </div>
        ))}
      </div>
    </div>
  )
}