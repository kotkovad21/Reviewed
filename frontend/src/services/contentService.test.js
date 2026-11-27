import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { checkBackend, getMode } from './dataSource'
import { addPlace, addReview, getPlaceOptions } from './dataService'
import { ApiError } from './httpClient'
import { dataUrlToBlob } from '../utils/imageUtils'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const HEALTH = { 'GET /api/health': () => json({ status: 'ok' }) }

// Falešný backend; uloží si poslední odeslaný požadavek pro kontrolu
function mockBackend(routes) {
  const calls = []
  const fn = vi.fn(async (url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${String(url).split('?')[0]}`
    calls.push({ key, body: options.body })
    const route = routes[key]
    if (route === 'down') throw new TypeError('Failed to fetch')
    return route ? route() : new Response(null, { status: 404 })
  })
  fn.calls = calls
  return fn
}

const REVIEW = {
  idPodniku: '35', datumNavstevy: '2026-11-10', utrata: '250', idViditelnosti: 2,
  text: 'Skvělé místo', hodnoceni: 5,
  stitky: [{ idStitku: 8, nazev: 'Zahrádka' }, { idStitku: 10, nazev: 'Wi-Fi' }],
  fotky: ['data:image/jpeg;base64,AAAA'],
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('přidání recenze přes backend', () => {
  it('pošle formulář s id štítků a fotkou jako soubor', async () => {
    const fetchMock = mockBackend({
      ...HEALTH,
      'POST /api/reviews': () => json({ idObsahu: 200 }, 201),
    })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    const created = await addReview(REVIEW, { idUzivatele: 3, prezdivka: 'Honza23' })
    expect(created.idObsahu).toBe(200)

    const body = fetchMock.calls.find((c) => c.key === 'POST /api/reviews').body
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('idPodniku')).toBe('35')
    expect(body.get('text')).toBe('Skvělé místo')
    expect(body.getAll('stitky')).toEqual(['8', '10'])
    expect(body.get('fotky')).toBeInstanceOf(Blob)
  })

  it('chybu validace ze serveru předá se zprávou a nepřepne do demo režimu', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({
        ...HEALTH,
        'POST /api/reviews': () => json({ error: 'Napište text recenze.' }, 400),
      })
    )
    await checkBackend()

    const error = await addReview(REVIEW, { idUzivatele: 3, prezdivka: 'x' }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Napište text recenze.')
    expect(getMode()).toBe('api')
  })

  it('bez backendu se recenze uloží do prohlížeče (demo)', async () => {
    vi.stubGlobal('fetch', mockBackend({ 'GET /api/health': 'down' }))
    await checkBackend()

    const created = await addReview(
      { ...REVIEW, idPodniku: '1', fotky: [] },
      { idUzivatele: 555, prezdivka: 'Dani' }
    )
    expect(created.autorPrezdivka).toBe('Dani')
    expect(created.stitky.map((s) => s.nazev)).toEqual(['Zahrádka', 'Wi-Fi'])
  })
})

describe('přidání podniku přes backend', () => {
  it('pošle všechna pole a profilovou fotku', async () => {
    const fetchMock = mockBackend({ ...HEALTH, 'POST /api/places': () => json({ idPodniku: 60 }, 201) })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    await addPlace({
      nazev: 'Nová kavárna', idTypu: '1', telefon: '', urlWebu: '', oteviraciDoba: '', popis: 'Popis',
      ulice: 'Dlouhá', cisloPopisne: '5', idMesta: '22', psc: '60200',
      profilovaFotka: 'data:image/jpeg;base64,AAAA',
    })

    const body = fetchMock.calls.find((c) => c.key === 'POST /api/places').body
    expect(body.get('nazev')).toBe('Nová kavárna')
    expect(body.get('idMesta')).toBe('22')
    expect(body.get('fotka')).toBeInstanceOf(Blob)
  })

  it('zakázaný přístup (403) se předá stránce', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'POST /api/places': () => new Response(null, { status: 403 }) })
    )
    await checkBackend()

    const error = await addPlace({
      nazev: 'X', idTypu: '1', telefon: '', urlWebu: '', oteviraciDoba: '', popis: '',
      ulice: 'U', cisloPopisne: '1', idMesta: '1', psc: '12345', profilovaFotka: null,
    }).catch((e) => e)
    expect(error.status).toBe(403)
  })
})

describe('výběr podniků a převod fotky', () => {
  it('podniky pro formulář se berou z API', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({
        ...HEALTH,
        'GET /api/places/options': () =>
          json([{ idPodniku: 35, nazev: 'Perníková Kavárna', typPodniku: { idTypuPodniku: 1 } }]),
      })
    )
    await checkBackend()

    expect((await getPlaceOptions())[0].nazev).toBe('Perníková Kavárna')
  })

  it('data URL se převede na Blob se správným typem', () => {
    const blob = dataUrlToBlob('data:image/jpeg;base64,AAAA')
    expect(blob.type).toBe('image/jpeg')
    expect(blob.size).toBe(3)
  })
})
