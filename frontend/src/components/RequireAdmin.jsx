import { Navigate, Outlet, useOutletContext } from 'react-router-dom'
import AsyncState from './AsyncState.jsx'
import { useAuth } from '../context/useAuth.js'

// Stránky jen pro adminy (role 2 nebo 3); ostatní skončí na úvodní stránce jako ve Springu
export default function RequireAdmin() {
  const { user, loading } = useAuth()
  const context = useOutletContext()

  if (loading) return <AsyncState loading />
  const isAdmin = user !== null && (user.idRole === 2 || user.idRole === 3)
  return isAdmin ? <Outlet context={context} /> : <Navigate to="/" replace />
}
