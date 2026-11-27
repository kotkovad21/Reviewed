import { useSyncExternalStore } from 'react'
import { getMode, subscribe } from '../services/dataSource.js'

// Aktuální zdroj dat: 'checking' | 'api' | 'demo'
export function useDataSource() {
  return useSyncExternalStore(subscribe, getMode)
}
