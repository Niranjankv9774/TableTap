import { Link, Outlet } from 'react-router-dom'
import OfflineBanner from '../components/OfflineBanner'

export default function CustomerLayout() {
  const table = sessionStorage.getItem('table')

  return (
    <div className="mx-auto min-h-screen max-w-xl">
      <OfflineBanner />
      <header className="flex items-center justify-between bg-white p-4 shadow-sm">
        <Link to="/menu" className="text-xl font-bold">TableTap</Link>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm">
          {table ? `Table ${table}` : 'No table'}
        </span>
      </header>
      <Outlet />
    </div>
  )
}