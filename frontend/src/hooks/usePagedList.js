import { useEffect, useRef, useState } from 'react'
import { useDataSource } from './useDataSource.js'

// Seznam s tlačítkem "Načíst další". fetchPage(page) vrací Promise<{ items, hasMore }>.
// Při změně deps (filtry) nebo zdroje dat se seznam načte znovu od první stránky.
export function usePagedList(fetchPage, deps) {
  const mode = useDataSource()
  const [state, setState] = useState({
    key: null, items: [], hasMore: false, page: 0, error: null, loadingMore: false,
  })
  const fetchRef = useRef(fetchPage)

  useEffect(() => {
    fetchRef.current = fetchPage
  })

  const key = JSON.stringify([deps, mode])

  useEffect(() => {
    if (mode === 'checking') return undefined
    let cancelled = false
    fetchRef.current(0).then(
      ({ items, hasMore }) =>
        !cancelled && setState({ key, items, hasMore, page: 0, error: null, loadingMore: false }),
      (error) =>
        !cancelled &&
        setState({ key, items: [], hasMore: false, page: 0, error, loadingMore: false })
    )
    return () => {
      cancelled = true
    }
  }, [key, mode])

  const loadMore = () => {
    const nextPage = state.page + 1
    setState((s) => ({ ...s, loadingMore: true }))
    fetchRef.current(nextPage).then(
      ({ items, hasMore }) =>
        setState((s) =>
          s.key !== key
            ? s
            : { ...s, items: [...s.items, ...items], hasMore, page: nextPage, loadingMore: false }
        ),
      (error) => setState((s) => (s.key !== key ? s : { ...s, error, loadingMore: false }))
    )
  }

  return {
    items: state.items,
    hasMore: state.hasMore,
    loadingMore: state.loadingMore,
    error: state.key === key ? state.error : null,
    loading: mode === 'checking' || state.key !== key,
    loadMore,
  }
}
