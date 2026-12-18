import { Link } from 'react-router-dom'
import { useTableOrders } from '../hooks/useTableOrders'
import { buildBill, downloadBill, loadBill } from '../lib/bill'
import { getTokens } from '../lib/session'

const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

export default function Bill() {
  const tokens = getTokens()
  const { orders, loaded } = useTableOrders(tokens)

  const live = buildBill(orders, orders.length > 0 && orders.every((o) => o.status === 'completed'))
  const bill = live ?? loadBill()

  if (tokens.length > 0 && !loaded && !bill) return <p className="p-6 text-center text-stone-500">Loading bill…</p>

  if (!bill) {
    return (
      <div className="p-6 text-center text-stone-500">
        <p className="text-4xl">🧾</p>
        <p className="mt-2">No bill yet. Place an order first.</p>
        <Link to="/menu" className="mt-3 inline-block underline">Browse the menu</Link>
      </div>
    )
  }

  return (
    <div className="p-4 pb-10">
      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <h1 className="text-2xl font-bold">☕ TableTap</h1>
        <p className="mt-2 text-sm text-stone-600">
          Bill no: <b>{bill.billNo}</b>
          <br />
          Table: <b>{bill.table}</b>
          <br />
          {when(bill.issuedAt)}
        </p>

        {!bill.closed && (
          <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
            Bill so far. More orders can still be added. The final bill is issued when the staff close your table.
          </p>
        )}

        {bill.orders.map((o) => (
          <section key={o.number} className="mt-4">
            <h2 className="font-bold">
              Order {o.number} <span className="text-sm font-normal text-stone-500">{when(o.time)}</span>
            </h2>
            <ul className="mt-1 divide-y">
              {o.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-3 py-2 text-sm">
                  <div>
                    <b>{l.qty} ×</b> {l.name}
                    {l.options.length > 0 && <span className="block text-stone-500">{l.options.join(' · ')}</span>}
                    {l.notes && <em className="block text-stone-500">"{l.notes}"</em>}
                    <span className="block text-xs text-stone-400">₹{l.unit} each</span>
                  </div>
                  <span className="font-medium">₹{l.amount}</span>
                </li>
              ))}
            </ul>
            <p className="flex justify-between border-t pt-1 text-sm font-semibold">
              <span>Order total</span>
              <span>₹{o.total}</span>
            </p>
          </section>
        ))}

        <p className="mt-5 flex justify-between border-t-2 border-stone-800 pt-3 text-xl font-bold">
          <span>Total</span>
          <span>₹{bill.total}</span>
        </p>
        <p className="mt-3 text-xs text-stone-400">This is an order summary, not a payment receipt.</p>
      </div>

      <button
        onClick={() => downloadBill(bill)}
        className="mt-4 h-12 w-full rounded-xl bg-amber-700 font-semibold text-white"
      >
        ⬇ Download bill
      </button>
      <Link to="/menu" className="mt-4 block text-center underline">Back to menu</Link>
    </div>
  )
}