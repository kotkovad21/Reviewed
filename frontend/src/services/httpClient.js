// Tenký obal nad fetch pro volání Spring API (přes proxy ve Vite jde /api na localhost:8080)

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const REQUEST_TIMEOUT_MS = 8000

export function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer))
}

// Odpověď bez těla (204) nebo bez JSON vrátí null
async function readJson(res) {
  if (res.status === 204) return null
  const isJson = (res.headers.get('content-type') || '').includes('json')
  return isJson ? res.json() : null
}

// GET s query parametry (pole se pošle opakovaně: tags=a&tags=b).
// 404 a 204 vrátí null, ostatní chyby vyhodí ApiError (status 401 = nepřihlášen, 5xx = chyba serveru).
export async function apiGet(path, params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) value.forEach((v) => query.append(key, v))
    else query.set(key, value)
  }
  const qs = query.toString()

  const res = await fetchWithTimeout(qs ? `${path}?${qs}` : path, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })

  if (res.status === 404) return null
  if (!res.ok) throw new ApiError(res.status, `API ${path} vrátilo ${res.status}`)
  return readJson(res)
}

// POST formuláře s fotkami (multipart). Content-Type nastaví prohlížeč sám (včetně hranice částí).
export async function apiSendForm(method, path, formData) {
  const res = await fetchWithTimeout(
    path,
    { method, credentials: 'include', headers: { Accept: 'application/json' }, body: formData },
    30000 // nahrávání fotek trvá déle
  )

  if (res.status >= 500) throw new ApiError(res.status, `API ${path} vrátilo ${res.status}`)
  return { ok: res.ok, status: res.status, data: await readJson(res) }
}

// POST / PUT / DELETE s JSON tělem. Vrací { ok, status, data } i pro chyby 4xx (např. špatné heslo),
// aby je šlo zobrazit uživateli. Chyba serveru (5xx) a výpadek sítě vyhodí výjimku.
export async function apiSend(method, path, body) {
  const res = await fetchWithTimeout(path, {
    method,
    credentials: 'include',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (res.status >= 500) throw new ApiError(res.status, `API ${path} vrátilo ${res.status}`)
  return { ok: res.ok, status: res.status, data: await readJson(res) }
}
