import { getLookups } from '../services/dataService.js'
import { useAsync } from './useAsync.js'

const EMPTY = { typyPodniku: [], stitky: [], viditelnosti: [], mesta: [] }

// Číselníky pro filtry: typy podniků, štítky, viditelnosti, města
export function useLookups() {
  const { data } = useAsync(() => getLookups(), [])
  return data ?? EMPTY
}
