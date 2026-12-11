import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { checkBackend, getMode } from './dataSource'
import {
  changeCity, changeEmail, changePassword, setProfilePhoto, updateProfile,
} from './accountService'
import { getReviewsByAuthor } from './dataService'
import { userPhotoUrl } from './photoService'
import { validateRegister } from '../utils/authValidation'
import {
  validateEmailChange, validatePasswordChange, validateProfile,
} from '../utils/profileValidation'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

// Falešný backend: klíč je "METODA /cesta", ukládá odeslané požadavky
function mockBackend(routes) {
  const calls = []
  const fn = vi.fn(async (url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${String(url).split('?')[0]}`
    calls.push({ key, url: String(url), body: options.body })
    const route = routes[key]
    return route ? route() : new Response(null, { status: 404 })
  })
  fn.calls = calls
  return fn
}

const HEALTH = { 'GET /api/health': () => json({ status: 'ok' }) }
const PROFILE = { prezdivka: 'Dani', krestniJmeno: 'Daniela', prijmeni: 'Kotková', popisProfilu: 'Ahoj' }

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('úprava profilu přes backend', () => {
  it('změny profilu se pošlou na /api/me/profile jako JSON', async () => {
    const fetchMock = mockBackend({ ...HEALTH, 'PUT /api/me/profile': () => json({ idUzivatele: 7 }) })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    expect(await updateProfile(7, PROFILE)).toEqual({ ok: true, errors: {} })
    const call = fetchMock.calls.find((c) => c.key === 'PUT /api/me/profile')
    expect(JSON.parse(call.body)).toEqual(PROFILE)
  })

  it('chyby z backendu (např. obsazená přezdívka) se vrátí ke zobrazení', async () => {
    const errors = { prezdivka: 'Tato přezdívka už je zabraná.' }
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'PUT /api/me/profile': () => json({ ok: false, errors }, 400) })
    )
    await checkBackend()

    expect(await updateProfile(7, PROFILE)).toEqual({ ok: false, errors })
    expect(getMode()).toBe('api')
  })

  it('e-mail, heslo a město mají vlastní endpointy', async () => {
    const ok = () => json({ idUzivatele: 7 })
    const fetchMock = mockBackend({
      ...HEALTH,
      'PUT /api/me/email': ok, 'PUT /api/me/password': ok, 'PUT /api/me/city': ok,
    })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    await changeEmail(7, { email: 'a@b.cz', heslo: 'tajne123' })
    await changePassword(7, { stareHeslo: 'a', noveHeslo: 'noveHeslo1', noveHesloZnovu: 'noveHeslo1' })
    await changeCity(7, { idMesta: 22, nazev: 'Brno' })

    const body = (key) => JSON.parse(fetchMock.calls.find((c) => c.key === key).body)
    expect(body('PUT /api/me/email')).toEqual({ email: 'a@b.cz', heslo: 'tajne123' })
    // potvrzení nového hesla zůstává v prohlížeči, na server jde jen staré a nové heslo
    expect(body('PUT /api/me/password')).toEqual({ stareHeslo: 'a', noveHeslo: 'noveHeslo1' })
    expect(body('PUT /api/me/city')).toEqual({ idMesta: 22 })
  })

  it('fotka se nahraje jako soubor a odebere přes DELETE', async () => {
    const ok = () => json({ idUzivatele: 7, maFotku: true })
    const fetchMock = mockBackend({ ...HEALTH, 'POST /api/me/photo': ok, 'DELETE /api/me/photo': ok })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    await setProfilePhoto(7, 'data:image/jpeg;base64,AAAA')
    await setProfilePhoto(7, null)

    const upload = fetchMock.calls.find((c) => c.key === 'POST /api/me/photo').body
    expect(upload).toBeInstanceOf(FormData)
    expect(upload.get('fotka')).toBeInstanceOf(Blob)
    expect(fetchMock.calls.some((c) => c.key === 'DELETE /api/me/photo')).toBe(true)
  })

  it('nepřihlášený (401) dostane obecnou chybu a nepřepne se do demo režimu', async () => {
    vi.stubGlobal(
      'fetch',
      mockBackend({ ...HEALTH, 'PUT /api/me/profile': () => new Response(null, { status: 401 }) })
    )
    await checkBackend()

    const result = await updateProfile(7, PROFILE)
    expect(result.ok).toBe(false)
    expect(Object.values(result.errors)[0]).toMatch(/nepodařilo/)
    expect(getMode()).toBe('api')
  })
})

describe('veřejný náhled vlastního profilu', () => {
  it('asPublic pošle na backend verejne=true', async () => {
    const fetchMock = mockBackend({ ...HEALTH, 'GET /api/users/7/reviews': () => json([]) })
    vi.stubGlobal('fetch', fetchMock)
    await checkBackend()

    await getReviewsByAuthor(7, 7, { asPublic: true })
    await getReviewsByAuthor(7, 7)

    const urls = fetchMock.calls.filter((c) => c.key === 'GET /api/users/7/reviews').map((c) => c.url)
    expect(urls[0]).toBe('/api/users/7/reviews?verejne=true')
    expect(urls[1]).toBe('/api/users/7/reviews')
  })

  it('v demo režimu autor ve veřejném náhledu nevidí své soukromé recenze', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await checkBackend()

    // recenze 6 je soukromá recenze autorky 101
    const own = (await getReviewsByAuthor(101, 101)).map((r) => r.idObsahu)
    const asPublic = (await getReviewsByAuthor(101, 101, { asPublic: true })).map((r) => r.idObsahu)

    expect(own).toContain(6)
    expect(asPublic).not.toContain(6)
  })
})

describe('adresa fotky uživatele', () => {
  it('bez fotky výchozí obrázek, s fotkou ze serveru, s verzí pro obnovení', () => {
    expect(userPhotoUrl({ idUzivatele: 3, maFotku: false })).toBe('/default_pfp.png')
    expect(userPhotoUrl({ idUzivatele: 3, maFotku: true })).toBe('/image/uzivatel/3')
    expect(userPhotoUrl({ idUzivatele: 3, maFotku: true }, 123)).toBe('/image/uzivatel/3?v=123')
  })
})

describe('limity podle sloupců v databázi', () => {
  // UZIVATELE: přezdívka 10, jména 30, popis 40, e-mail 20 znaků (Oracle uvádí bajty, tedy 4× víc)
  it('přezdívka má 3 až 10 znaků', () => {
    expect(validateProfile({ ...PROFILE, prezdivka: 'abc' }).prezdivka).toBeUndefined()
    expect(validateProfile({ ...PROFILE, prezdivka: 'x'.repeat(10) }).prezdivka).toBeUndefined()
    expect(validateProfile({ ...PROFILE, prezdivka: 'x'.repeat(11) }).prezdivka).toBeDefined()
  })

  it('jména mají nejvýše 30 znaků, popis nejvýše 40', () => {
    expect(validateProfile({ ...PROFILE, krestniJmeno: 'x'.repeat(30) }).krestniJmeno).toBeUndefined()
    expect(validateProfile({ ...PROFILE, krestniJmeno: 'x'.repeat(31) }).krestniJmeno).toBeDefined()
    expect(validateProfile({ ...PROFILE, prijmeni: 'x'.repeat(31) }).prijmeni).toBeDefined()
    expect(validateProfile({ ...PROFILE, popisProfilu: 'x'.repeat(40) }).popisProfilu).toBeUndefined()
    expect(validateProfile({ ...PROFILE, popisProfilu: 'x'.repeat(41) }).popisProfilu).toBeDefined()
  })

  it('e-mail má nejvýše 20 znaků při změně i při registraci', () => {
    const dvacet = 'a'.repeat(10) + '@email.cz' // 19 znaků
    const jedenadvacet = 'a'.repeat(12) + '@email.cz' // 21 znaků
    expect(validateEmailChange({ email: dvacet, heslo: 'x' }).email).toBeUndefined()
    expect(validateEmailChange({ email: jedenadvacet, heslo: 'x' }).email).toBeDefined()
    expect(validateRegister({ email: jedenadvacet, prezdivka: 'dani', heslo: 'tajne123' }).email).toBeDefined()
  })

  it('přezdívka při registraci má také nejvýše 10 znaků', () => {
    expect(validateRegister({ email: 'a@b.cz', prezdivka: 'x'.repeat(11), heslo: 'tajne123' }).prezdivka)
      .toBeDefined()
    expect(validateRegister({ email: 'a@b.cz', prezdivka: 'x'.repeat(10), heslo: 'tajne123' }).prezdivka)
      .toBeUndefined()
  })
})

describe('validace profilu', () => {
  it('profil vyžaduje přezdívku 3 až 40 znaků, jména a popis do 160 znaků', () => {
    expect(validateProfile(PROFILE)).toEqual({})
    expect(validateProfile({ ...PROFILE, prezdivka: 'ab' }).prezdivka).toBeDefined()
    expect(validateProfile({ ...PROFILE, prezdivka: 'x'.repeat(41) }).prezdivka).toBeDefined()
    expect(validateProfile({ ...PROFILE, krestniJmeno: ' ' }).krestniJmeno).toBeDefined()
    expect(validateProfile({ ...PROFILE, prijmeni: '' }).prijmeni).toBeDefined()
    expect(validateProfile({ ...PROFILE, popisProfilu: 'x'.repeat(161) }).popisProfilu).toBeDefined()
  })

  it('e-mail musí být platný a potvrzený heslem', () => {
    expect(validateEmailChange({ email: 'a@b.cz', heslo: 'x' })).toEqual({})
    expect(validateEmailChange({ email: 'neplatny', heslo: 'x' }).email).toBeDefined()
    expect(validateEmailChange({ email: 'a@b.cz', heslo: '' }).heslo).toBeDefined()
  })

  it('nové heslo má 6 až 80 znaků a musí se shodovat', () => {
    const ok = { stareHeslo: 'a', noveHeslo: 'noveHeslo1', noveHesloZnovu: 'noveHeslo1' }
    expect(validatePasswordChange(ok)).toEqual({})
    expect(validatePasswordChange({ ...ok, noveHeslo: '123', noveHesloZnovu: '123' }).noveHeslo).toBeDefined()
    expect(validatePasswordChange({ ...ok, noveHesloZnovu: 'jine' }).noveHesloZnovu).toBeDefined()
    expect(validatePasswordChange({ ...ok, stareHeslo: '' }).stareHeslo).toBeDefined()
  })
})
