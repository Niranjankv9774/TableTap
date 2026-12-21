import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout'
import StaffLayout from './layouts/StaffLayout'
import AdminLayout from './layouts/AdminLayout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import TableWelcome from './pages/TableWelcome'
import CustomerMenu from './pages/CustomerMenu'
import MenuList from './pages/MenuList'
import ItemDetails from './pages/ItemDetails'
import Cart from './pages/Cart'
import OrderTracking from './pages/OrderTracking'
import KitchenDashboard from './pages/KitchenDashboard'
import AdminDashboard from './pages/AdminDashboard'
import AdminOrders from './pages/AdminOrders'
import AdminQr from './pages/AdminQr'
import Login from './pages/Login'
import { saveTable } from './lib/session'
import OfflineSync from './components/OfflineSync'
import Bill from './pages/Bill'

// QR landing: /t/5 saves the table number, then opens the welcome screen
function TableEntry() {
  const { tableNo = '' } = useParams()
  if (!saveTable(tableNo)) {
    return (
      <div className="p-6 text-center">
        <p className="text-4xl">⚠️</p>
        <p className="mt-2 font-semibold">Invalid table QR code</p>
        <p className="text-gray-600">Please scan the code on your table again, or ask staff.</p>
      </div>
    )
  }
  return <Navigate to="/welcome" replace />
}

export default function App() {
  return (
    <>
      <OfflineSync />
    <Routes>
      <Route path="/t/:tableNo" element={<TableEntry />} />

      {/* Customer */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Navigate to="/welcome" replace />} />
        <Route path="/welcome" element={<TableWelcome />} />
        <Route path="/menu" element={<CustomerMenu />} />
        <Route path="/menu/:categoryId" element={<MenuList />} />
        <Route path="/item/:id" element={<ItemDetails />} />
        <Route path="/order" element={<Cart />} />
        <Route path="/order/status" element={<OrderTracking />} />
        <Route path="/order/bill" element={<Bill />} />
      </Route>

      {/* One login for staff and admin */}
      <Route path="/login" element={<Login />} />
      <Route path="/staff/login" element={<Navigate to="/login" replace />} />
      <Route path="/admin/login" element={<Navigate to="/login" replace />} />

      {/* Kitchen: staff role only */}
      <Route element={<ProtectedRoute />}>
        <Route element={<StaffLayout />}>
          <Route path="/kitchen" element={<KitchenDashboard />} />
        </Route>
      </Route>

      {/* Admin: admin role only */}
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/orders" replace />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/products" element={<AdminDashboard />} />
          <Route path="/admin/qr" element={<AdminQr />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/welcome" replace />} />
    </Routes>
    </>
  )
}