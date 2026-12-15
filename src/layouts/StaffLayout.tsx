import { Link, Outlet, useNavigate } from 'react-router-dom'
import OfflineBanner from '../components/OfflineBanner'

export default function StaffLayout() {
  const navigate = useNavigate()

  const logout = () => {
    sessionStorage.removeItem('staff')
    navigate('/login')
  }

  return (
    <div className="mx-auto max-w-4xl">
      <OfflineBanner />
      <nav className="flex items-center gap-4 border-b bg-white p-4">
        <Link to="/kitchen" className="font-semibold">Kitchen</Link>
        <Link to="/admin" className="font-semibold">Admin</Link>
        <button onClick={logout} className="ml-auto text-sm underline">Log out</button>
      </nav>
      <div className="p-4">
        <Outlet />
      </div>
    </div>
  )
}