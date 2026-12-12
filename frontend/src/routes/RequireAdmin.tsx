import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { BrandLoader } from '../components/admin/BrandLoader'

export function RequireAdmin() {
  const { token, hydrated } = useAuth()
  const location = useLocation()

  if (!hydrated) {
    return <BrandLoader />
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
