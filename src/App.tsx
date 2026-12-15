import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import CustomerLayout from './layouts/CustomerLayout'
import StaffLayout from './layouts/StaffLayout'
import ProtectedRoute from './components/ProtectedRoute'
import CustomerMenu from './pages/CustomerMenu'
import ItemDetails from './pages/ItemDetails'
import OrderTracking from './pages/OrderTracking'
import KitchenDashboard from './pages/KitchenDashboard'
import AdminDashboard from './pages/AdminDashboard'
import Login from './pages/Login'
import MenuList from './pages/MenuList'

// QR landing: /t/5 saves the table number, then opens the menu
function TableEntry() {
  const { tableNo } = useParams()
  if (tableNo) sessionStorage.setItem('table', tableNo)
  return <Navigate to="/menu" replace />
}

export default function App() {
  return (

    <Routes>
      <Route path="/t/:tableNo" element={<TableEntry />} />

      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Navigate to="/menu" replace />} />
        <Route path="/menu" element={<CustomerMenu />} />
        <Route path="/menu/:categoryId" element={<MenuList />} />
        <Route path="/item/:id" element={<ItemDetails />} />
        <Route path="/order" element={<OrderTracking />} />
        <Route path="/order/:id" element={<OrderTracking />} />
      </Route>


      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<StaffLayout />}>
          <Route path="/kitchen" element={<KitchenDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/menu" replace />} />
    </Routes>
  )
}