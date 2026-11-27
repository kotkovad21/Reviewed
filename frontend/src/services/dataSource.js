// Zdroj dat: aplikace se nejdřív zkusí připojit k backendu (režim "api").
// Když to nejde (VPN, backend neběží), přepne se na ukázková data (režim "demo").
import { ApiError, fetchWithTimeout } from './httpClient.js'

const HEALTH_TIMEOUT_MS = 2500

let mode = 'checking' // 'checking' | 'api' | 'demo'
let ready = null
const listeners = new Set()

function setMode(next) {
  if (next === mode) return
  mode = next
  listeners.forEach((listener) => listener())
}

export const getMode = () => mode

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Zeptá se backendu na /api/health. Vrací Promise, která se splní, jakmile je režim rozhodnutý.
export function checkBackend() {
  setMode('checking')
  ready = fetchWithTimeout('/api/health', {}, HEALTH_TIMEOUT_MS)
    .then(async (res) => {
      const isJson = (res.headers.get('content-type') || '').includes('json')
      const body = res.ok && isJson ? await res.json() : null
      setMode(body && body.status === 'ok' ? 'api' : 'demo')
    })
    .catch(() => setMode('demo'))
  return ready
}

export const whenReady = () => ready ?? checkBackend()

export const switchToDemo = () => setMode('demo')

// Zavolá API; když backend nejde zastihnout (síť, timeout, chyba serveru 5xx), přepne aplikaci
// do Demo režimu a použije ukázková data. Chyby 4xx (např. 401 nepřihlášen) se předají dál,
// protože backend funguje, jen odmítl požadavek.
// apiFn může být null (funkce, která zatím není napojená na backend) - pak se rovnou použije mockFn.
export async function callWithFallback(apiFn, mockFn) {
  if (apiFn) {
    await whenReady()
    if (mode === 'api') {
      try {
        return await apiFn()
      } catch (error) {
        const clientError = error instanceof ApiError && error.status < 500
        if (clientError) throw error
        switchToDemo()
      }
    }
  }
  return mockFn()
}
