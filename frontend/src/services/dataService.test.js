import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { checkBackend, getMode } from './dataSource'
import { getHome, getPlace, getPlaces, getReview, getReviews } from './dataService'

// Falešný fetch: odpovědi podle adresy; "down" simuluje nedostupný backend (VPN vypadne)
function mockFetch(routes) {
  return vi.fn(async (url) => {
    const path = String(url).split('?')[0]
    const route = routes[path]
    if (route === 'down') throw new TypeError('Failed to fetch')
    if (!route) return new Response('{}', { status: 404 })
    return new Response(JSON.stringify(route.body), {
      status: route.status ?? 200,
      headers: { 'content-type': 'application/json' },
    })
  })
}

const HEALTH_OK = { '/api/health': { body: { status: 'ok' } } }

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('výběr zdroje dat', () => {
  it('při dostupném backendu přepne do režimu api a vrací data z API', async () => {
    const apiPlaces = { items: [{ idPodniku: 99, nazev: 'Z databáze' }], hasMore: false }
    vi.stubGlobal('fetch', mockFetch({ ...HEALTH_OK, '/api/places': { body: apiPlaces } }))

    await checkBackend()
    expect(getMode()).toBe('api')

    const result = await getPlaces({ order: 'popular', business: 'all', tags: [] }, null, 0)
    expect(result.items[0].nazev).toBe('Z databáze')
  })

  it('při nedostupném backendu přepne do režimu demo a vrací ukázková data', async () => {
    vi.stubGlobal('fetch', mockFetch({ '/api/health': 'down' }))

    await checkBackend()
    expect(getMode()).toBe('demo')

    const home = await getHome(null)
    expect(home.podniky).toHaveLength(3)
    expect(home.recenze.length).toBeGreaterThan(0)
  })

  it('když backend odpoví chybou 500, použijí se ukázková data', async () => {
    vi.stubGlobal(
      'fetch',
      mockFetch({ ...HEALTH_OK, '/api/places': { status: 500, body: {} } })
    )

    await checkBackend()
    const result = await getPlaces({ order: 'abc', business: 'all', tags: [] }, null, 0)

    expect(getMode()).toBe('demo')
    expect(result.items.length).toBeGreaterThan(0)
  })

  it('když backend spadne až za běhu, aplikace se přepne do demo režimu', async () => {
    vi.stubGlobal('fetch', mockFetch({ ...HEALTH_OK, '/api/reviews': 'down' }))

    await checkBackend()
    expect(getMode()).toBe('api')

    const result = await getReviews({ business: 'all', tags: [] }, null, 0)
    expect(getMode()).toBe('demo')
    expect(result.items.length).toBeGreaterThan(0)
  })

  it('odpověď 404 vrátí null a nepřepíná do demo režimu', async () => {
    vi.stubGlobal('fetch', mockFetch(HEALTH_OK))

    await checkBackend()
    expect(await getPlace(12345, null)).toBeNull()
    expect(await getReview(12345, null)).toBeNull()
    expect(getMode()).toBe('api')
  })

  it('HTML místo JSON na /api/health (např. bez proxy) znamená demo režim', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }))
    )

    await checkBackend()
    expect(getMode()).toBe('demo')
  })
})
