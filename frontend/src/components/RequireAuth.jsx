import { Navigate, Outlet, useOutletContext } from 'react-router-dom'
import AsyncState from './AsyncState.jsx'
import { useAuth } from '../context/useAuth.js'

// Stránky jen pro přihlášené (jako redirect:/login ve Springu)
export default function RequireAuth() {
  const { user, loading } = useAuth()
  const context = useOutletContext()

  if (loading) return <AsyncState loading />
  return user ? <Outlet context={context} /> : <Navigate to="/login" replace />
}
