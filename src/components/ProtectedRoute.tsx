import { Navigate, Outlet } from 'react-router-dom'
import { useRole } from '../hooks/useRole'

// Kitchen pages: staff role only
export default function ProtectedRoute() {
  const { role, loading } = useRole()

  if (loading) return <p className="p-6 text-center text-stone-500">Checking login…</p>
  return role === 'staff' ? <Outlet /> : <Navigate to="/staff/login" replace />
}