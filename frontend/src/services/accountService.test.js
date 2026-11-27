import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { checkBackend, getMode } from './dataSource'
import { fetchCurrentUser, login, register } from './accountService'
import { getFriends, getReviews } from './dataService'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

// Falešný backend: klíč je "METODA /cesta"
function mockBackend(routes) {
  return vi.fn(async (url, options = {}) => {
    const path = String(url).split('?')[0]
    const route = routes[`${options.method ?? 'GET'} ${path}`]
    if (route === 'down') throw new TypeError('Failed to fetch')
    if (!route) return new Response(null, { status: 404 })
    return route()
  })
}

const HEALTH = { 'GET /api/health': () => json({ status: 'ok' }) }
const ME = { idUzivatele: 7, prezdivka: 'Dani', email: 'dani@example.com', idRole: 1 }

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('přihlášení přes backend', () => {
  it('úspěšné přihlášení vrátí uživatele z databáze', async () => {
    vi.stubGlobal('fetch', mockBackend({ ...HEALTH, 'POST /api/login': () => json(ME) }))
    await checkBackend()

    expect(await login('dani@example.com', 'tajne123')).toEqual(ME)
    expect(getMode()).toBe('api')
  })

  it('špatné heslo (401) vrátí null a nepřepne do demo režimu', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'POST /api/login': () => new Response(null, { status: 401 }) })
    )
    await checkBackend()

    expect(await login('dani@example.com', 'spatne')).toBeNull()
    expect(getMode()).toBe('api')
  })

  it('nepřihlášený uživatel (204) je null', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'GET /api/me': () => new Response(null, { status: 204 }) })
    )
    await checkBackend()

    expect(await fetchCurrentUser()).toBeNull()
  })

  it('registrace vrátí chyby z backendu (např. obsazený e-mail)', async () => {
    const errors = { email: 'Tento e-mail už je zaregistrovaný.' }
    vi.stubGlobal(
      'fetch',
      mockBackend({
        ...HEALTH,
        'POST /api/register': () => json({ ok: false, errors }, 400),
      })
    )
    await checkBackend()

    const result = await register({ email: 'a@b.cz', prezdivka: 'dani', heslo: 'tajne123' })
    expect(result).toEqual({ ok: false, errors })
  })
})

describe('chyby API', () => {
  it('chyba 401 u chráněných dat se předá stránce a nepřepne do demo režimu', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'GET /api/friends': () => new Response(null, { status: 401 }) })
    )
    await checkBackend()

    await expect(getFriends(7)).rejects.toMatchObject({ status: 401 })
    expect(getMode()).toBe('api')
  })

  it('moje recenze se berou z /api/reviews/mine', async () => {
    const mine = vi.fn(() => json({ items: [{ idObsahu: 5 }], hasMore: false }))
    vi.stubGlobal('fetch', mockBackend({ ...HEALTH, 'GET /api/reviews/mine': mine }))
    await checkBackend()

    const page = await getReviews({ mine: true, business: 'all', tags: [] }, 7, 0)
    expect(page.items[0].idObsahu).toBe(5)
    expect(mine).toHaveBeenCalledTimes(1)
  })
})

describe('demo režim', () => {
  it('přihlášení a registrace fungují s ukázkovým účtem, když backend neběží', async () => {
    vi.stubGlobal('fetch', mockBackend({ 'GET /api/health': 'down' }))
    await checkBackend()
    expect(getMode()).toBe('demo')

    expect((await register({ email: 'x@y.cz', prezdivka: 'xavier', heslo: 'tajne123' })).ok).toBe(true)
    const user = await login('x@y.cz', 'tajne123')
    expect(user.prezdivka).toBe('xavier')
    expect((await fetchCurrentUser()).email).toBe('x@y.cz')
  })

  it('ukázkový administrátor se dá přihlásit', async () => {
    vi.stubGlobal('fetch', mockBackend({ 'GET /api/health': 'down' }))
    await checkBackend()

    const admin = await login('admin@reviewed.cz', 'admin123')
    expect(admin.idRole).toBe(3)
  })
})
