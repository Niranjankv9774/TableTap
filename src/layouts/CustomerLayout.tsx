import { Link, Outlet, useLocation } from 'react-router-dom'
import BillWatcher from '../components/BillWatcher'
import OfflineBanner from '../components/OfflineBanner'
import ReadyAlert from '../components/ReadyAlert'
import { useCart } from '../hooks/useCart'
import { getTable } from '../lib/session'

export default function CustomerLayout() {
  const table = getTable()
  const { count, total } = useCart()
  const { pathname } = useLocation()
  const showBar = count > 0 && pathname !== '/welcome' && pathname !== '/order'

  return (
    <div className="mx-auto min-h-screen max-w-xl pb-24">
      <div className="print:hidden"><OfflineBanner /></div>
      <ReadyAlert />
      <BillWatcher />
      <header className="flex items-center justify-between bg-white p-4 shadow-sm print:hidden">
        <Link to="/welcome" className="text-xl font-bold">TableTap</Link>
        <div className="flex items-center gap-2">
          <Link to="/order/status" className="text-sm underline">My order</Link>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
            {table ? `Table ${table}` : 'No table'}
          </span>
        </div>
      </header>

      <Outlet />

      {showBar && (
        <Link
          to="/order"
          className="fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-xl items-center justify-between rounded-2xl bg-amber-700 p-4 text-white shadow-lg print:hidden"
        >
          <span>{count} item{count > 1 && 's'}</span>
          <span className="font-semibold">View cart · ₹{total}</span>
        </Link>
      )}
    </div>
  )
}