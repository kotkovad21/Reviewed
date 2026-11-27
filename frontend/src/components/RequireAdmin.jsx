import { Navigate, Outlet, useOutletContext } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

// Stránky jen pro adminy (role 2 nebo 3); ostatní skončí na úvodní stránce jako ve Springu
export default function RequireAdmin() {
  const { user } = useAuth()
  const context = useOutletContext()
  const isAdmin = user !== null && (user.idRole === 2 || user.idRole === 3)
  return isAdmin ? <Outlet context={context} /> : <Navigate to="/" replace />
}
