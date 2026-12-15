import { Navigate, Outlet } from 'react-router-dom'

export default function ProtectedRoute() {
  return sessionStorage.getItem('staff') ? <Outlet /> : <Navigate to="/login" replace />
}
