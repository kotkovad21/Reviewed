import { useEffect, useRef, useState } from 'react'
import { useDataSource } from './useDataSource.js'

// Načtení dat pro stránku. deps jsou hodnoty (čísla, texty), při jejichž změně se data načtou znovu.
// Vrací { data, loading, error, reload }. Při přepnutí API <-> Demo se data načtou znovu.
export function useAsync(fn, deps) {
  const mode = useDataSource()
  const [reloads, setReloads] = useState(0)
  const [result, setResult] = useState({ key: null, data: null, error: null })
  const fnRef = useRef(fn)

  useEffect(() => {
    fnRef.current = fn
  })

  const key = JSON.stringify([deps, mode, reloads])

  useEffect(() => {
    if (mode === 'checking') return undefined
    let cancelled = false
    fnRef.current().then(
      (data) => !cancelled && setResult({ key, data, error: null }),
      (error) => !cancelled && setResult({ key, data: null, error })
    )
    return () => {
      cancelled = true
    }
  }, [key, mode])

  return {
    data: result.data,
    error: result.key === key ? result.error : null,
    loading: mode === 'checking' || result.key !== key,
    reload: () => setReloads((n) => n + 1),
  }
}
