import { useEffect, useState } from 'react'
import { AuthContext } from './authContext.js'
import { useDataSource } from '../hooks/useDataSource.js'
import * as account from '../services/accountService.js'
import { getMode } from '../services/dataSource.js'

// Stav přihlášení. Při dostupném backendu je to uživatel z databáze (session cookie),
// jinak ukázkový uživatel z LocalStorage. Při přepnutí zdroje dat se přihlášení načte znovu.
export default function AuthProvider({ children }) {
  const mode = useDataSource()
  const [session, setSession] = useState({ mode: null, user: null })

  useEffect(() => {
    if (mode === 'checking') return undefined
    let cancelled = false
    account.fetchCurrentUser().then(
      (user) => !cancelled && setSession({ mode, user }),
      () => !cancelled && setSession({ mode, user: null })
    )
    return () => {
      cancelled = true
    }
  }, [mode])

  const loading = mode === 'checking' || session.mode !== mode
  const user = loading ? null : session.user

  // vrací true při úspěchu, false při špatném e-mailu nebo heslu
  const login = async (email, heslo) => {
    const loggedIn = await account.login(email, heslo)
    setSession({ mode: getMode(), user: loggedIn })
    return loggedIn !== null
  }

  const logout = async () => {
    await account.logout()
    setSession({ mode: getMode(), user: null })
  }

  // vrací { ok, errors }
  const register = (data) => account.register(data)

  // Načte přihlášeného uživatele znovu (po úpravě profilu nebo účtu)
  const refreshUser = async () => {
    const current = await account.fetchCurrentUser()
    setSession({ mode: getMode(), user: current })
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}
