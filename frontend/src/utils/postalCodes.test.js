import { describe, it, expect } from 'vitest'
import { cityForPsc, pscBelongsToCity, pscForCity } from './postalCodes'

// všech 31 měst z číselníku v databázi
const DB_CITIES = [
  'Benešov', 'Brno', 'Břeclav', 'Cheb', 'Chrudim', 'České Budějovice', 'Havířov', 'Hradec Králové',
  'Jablonec nad Nisou', 'Jihlava', 'Karlovy Vary', 'Kladno', 'Klatovy', 'Kroměříž', 'Liberec',
  'Mladá Boleslav', 'Most', 'Olomouc', 'Opava', 'Ostrava', 'Pardubice', 'Písek', 'Plzeň', 'Praha',
  'Přerov', 'Tábor', 'Trutnov', 'Třebíč', 'Ústí nad Labem', 'Zlín', 'Znojmo',
]

describe('PSČ a město', () => {
  it('každé město z databáze má PSČ o 5 číslicích', () => {
    for (const city of DB_CITIES) {
      expect(pscForCity(city), city).toMatch(/^\d{5}$/)
    }
  })

  it('hlavní PSČ města se vrátí zpět na stejné město', () => {
    for (const city of DB_CITIES) {
      expect(cityForPsc(pscForCity(city)), city).toBe(city)
    }
  })

  it('město podle PSČ s mezerou i bez ní', () => {
    expect(cityForPsc('602 00')).toBe('Brno')
    expect(cityForPsc('53002')).toBe('Pardubice')
    expect(cityForPsc('110 00')).toBe('Praha')
  })

  it('velká města poznají víc PSČ (různé městské části)', () => {
    expect(cityForPsc('14000')).toBe('Praha')
    expect(cityForPsc('63900')).toBe('Brno')
    expect(cityForPsc('70800')).toBe('Ostrava')
    expect(cityForPsc('32600')).toBe('Plzeň')
  })

  it('PSČ bez shody nebo příliš krátké nevrátí žádné město', () => {
    expect(cityForPsc('99999')).toBeNull()
    expect(cityForPsc('60')).toBeNull()
    expect(cityForPsc('')).toBeNull()
    expect(pscForCity('Neexistující')).toBeNull()
  })

  it('PSČ používané v databázi má přednost před tabulkou', () => {
    // Pardubice: v databázi 53003, tabulka má 53002
    expect(pscForCity('Pardubice', ['53003'])).toBe('53003')
    // PSČ se zapsané s mezerou se vrátí bez ní
    expect(pscForCity('Brno', ['602 00'])).toBe('60200')
  })

  it('PSČ z databáze, které k městu nepatří (testovací data), se přeskočí', () => {
    // Most: v databázi 54101 (patří Trutnovu) a 12345, tabulka tedy rozhodne
    expect(pscForCity('Most', ['54101', '12345'])).toBe('43401')
    // Hradec Králové: 54101 se přeskočí, platné 50003 vyhraje
    expect(pscForCity('Hradec Králové', ['54101', '50003'])).toBe('50003')
  })

  it('město bez PSČ v databázi použije tabulku', () => {
    expect(pscForCity('Opava', [])).toBe('74601')
    expect(pscForCity('Opava')).toBe('74601')
  })

  it('pscBelongsToCity rozpozná, jestli PSČ k městu patří', () => {
    expect(pscBelongsToCity('60200', 'Brno')).toBe(true)
    expect(pscBelongsToCity('63900', 'Brno')).toBe(true)
    expect(pscBelongsToCity('11000', 'Brno')).toBe(false)
    expect(pscBelongsToCity('', 'Brno')).toBe(false)
  })
})
