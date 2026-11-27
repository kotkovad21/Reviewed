import { useContext } from 'react'
import { AuthContext } from './authContext.js'

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth musí být uvnitř <AuthProvider>')
  return ctx
}
