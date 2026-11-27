import { beforeEach, describe, it, expect } from 'vitest'
import { addPlace, addReview, getPlace, getReview, getReviewsForPlace } from './mockDataService'
import { fotkaUrl } from './photoService'

beforeEach(() => localStorage.clear())

const autor = { idUzivatele: 555, prezdivka: 'Dani' }

describe('addReview', () => {
  const data = {
    idPodniku: '1', datumNavstevy: '2026-11-10', utrata: '250', idViditelnosti: 2,
    text: '  Skvělé místo  ', hodnoceni: 5, stitky: ['Wi-Fi'], fotky: [],
  }

  it('přidá recenzi, která je vidět na detailu podniku', () => {
    const nova = addReview(data, autor)

    expect(nova.text).toBe('Skvělé místo')
    expect(nova.idAutora).toBe(555)
    expect(getReview(nova.idObsahu, null).podnik.nazev).toBe('Kavárna U Mostu')
    expect(getReviewsForPlace(1, null).some((r) => r.idObsahu === nova.idObsahu)).toBe(true)
  })

  it('přidělí nové unikátní id', () => {
    const a = addReview(data, autor)
    const b = addReview(data, autor)
    expect(b.idObsahu).toBe(a.idObsahu + 1)
  })

  it('uloží fotky a vrátí je přes fotkaUrl', () => {
    const nova = addReview({ ...data, fotky: ['data:image/jpeg;base64,AAAA'] }, autor)
    expect(fotkaUrl(nova.fotky[0].idFotky)).toBe('data:image/jpeg;base64,AAAA')
  })

  it('bez fotky ve Springu se použije adresa /image/fotka/{id}', () => {
    expect(fotkaUrl(12345)).toBe('/image/fotka/12345')
  })
})

describe('addPlace', () => {
  it('přidá podnik s typem a městem podle id', () => {
    const novy = addPlace({
      nazev: ' Nová kavárna ', idTypu: '1', telefon: '', urlWebu: '', oteviraciDoba: '', popis: '',
      ulice: 'Dlouhá', cisloPopisne: '5', idMesta: '2', psc: '60200', profilovaFotka: null,
    })

    expect(novy.nazev).toBe('Nová kavárna')
    expect(novy.typPodniku.nazev).toBe('Kavárna')
    expect(novy.adresa.mesto.nazev).toBe('Brno')
    expect(getPlace(novy.idPodniku, null).nazev).toBe('Nová kavárna')
  })
})
