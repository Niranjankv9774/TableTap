import { Navigate, Outlet } from 'react-router-dom'
import { useRole } from '../hooks/useRole'

export default function AdminRoute() {
  const { role, loading } = useRole()
  if (loading) return <p className="p-6 text-center text-stone-500">Checking permission…</p>
  return role === 'admin' ? <Outlet /> : <Navigate to="/admin/login" replace />
}