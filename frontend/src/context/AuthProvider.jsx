import { useState } from 'react'
import { AuthContext } from './authContext.js'
import * as authService from '../services/authService.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser())

  // vrací true při úspěchu, false při špatných údajích
  const login = (email, heslo) => {
    const loggedIn = authService.login(email, heslo)
    setUser(loggedIn)
    return loggedIn !== null
  }

  const logout = () => {
    authService.logout()
    setUser(null)
  }

  // vrací { ok, errors }
  const register = (data) => authService.register(data)

  return (
    <AuthContext.Provider value={{ user, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  )
}
