import { Navigate, Outlet } from 'react-router-dom'
import { useRole } from '../hooks/useRole'

export default function AdminRoute() {
  const { role, loading } = useRole()
  if (loading) return <p className="p-6 text-center text-stone-500">Checking permission…</p>
  if (role === 'admin') return <Outlet />
  if (role === 'staff') return <Navigate to="/kitchen" replace />
  return <Navigate to="/login" replace />
}