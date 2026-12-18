import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import OfflineBanner from '../components/OfflineBanner'
import { supabase } from '../lib/supabase'

export default function AdminLayout() {
  const navigate = useNavigate()

  const logout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const link = ({ isActive }: { isActive: boolean }) =>
    `font-semibold ${isActive ? 'text-amber-800 underline' : 'text-stone-700'}`

  return (
    <div className="mx-auto max-w-5xl">
      <div className="print:hidden"><OfflineBanner /></div>
      <nav className="flex flex-wrap items-center gap-4 border-b bg-white p-4 print:hidden">
        <span className="rounded bg-amber-100 px-2 text-sm font-bold text-amber-900">ADMIN</span>
        <NavLink to="/admin/orders" className={link}>Orders</NavLink>
        <NavLink to="/admin/products" className={link}>Products</NavLink>
        <NavLink to="/admin/qr" className={link}>QR codes</NavLink>
        <button onClick={logout} className="ml-auto text-sm underline">Log out</button>
      </nav>
      <div className="p-4">
        <Outlet />
      </div>
    </div>
  )
}