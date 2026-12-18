import { Navigate, Outlet } from 'react-router-dom'
import { useRole } from '../hooks/useRole'

export default function ProtectedRoute() {
  const { role, loading } = useRole()
  if (loading) return <p className="p-6 text-center text-stone-500">Checking login…</p>
  if (role === 'staff') return <Outlet />
  if (role === 'admin') return <Navigate to="/admin/orders" replace />
  return <Navigate to="/login" replace />
}