import { beforeEach, describe, it, expect } from 'vitest'
import { getPlaces, getReviews, getReview, deleteReview } from './mockDataService'

beforeEach(() => localStorage.clear())

describe('getPlaces', () => {
  it('filtruje podle typu podniku', () => {
    const bary = getPlaces({ business: '4' })
    expect(bary.length).toBeGreaterThan(0)
    expect(bary.every((p) => p.typPodniku.idTypuPodniku === 4)).toBe(true)
  })

  it('filtruje podle štítků (všechny musí sedět)', () => {
    const result = getPlaces({ tags: ['Dobrá káva', 'Pet friendly'] })
    expect(result.map((p) => p.nazev)).toEqual(['Kavárna Zrno'])
  })

  it('řadí abecedně', () => {
    const names = getPlaces({ order: 'abc' }).map((p) => p.nazev)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'cs')))
  })
})

describe('getReviews', () => {
  it('skryje recenzi "Pouze já" cizím uživatelům', () => {
    expect(getReviews({}, null).some((r) => r.idObsahu === 6)).toBe(false)
    expect(getReviews({}, 101).some((r) => r.idObsahu === 6)).toBe(true)
  })

  it('zobrazí autora anonymní recenze jen jejímu autorovi', () => {
    expect(getReview(5, null).autor).toBe('Anonym')
    expect(getReview(5, 103).autor).toBe('Eva')
  })
})

describe('deleteReview', () => {
  it('odstraní recenzi a změna přežije načtení', () => {
    deleteReview(1)
    expect(getReview(1, null)).toBeNull()
  })
})
