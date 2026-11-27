import { beforeEach, describe, it, expect } from 'vitest'
import { getPlace, getReviewsForPlace, getReviews, getReview } from './mockDataService'

const ADMIN_ID = 999001 // ukázkový administrátor z authService
const USER_ID = 555

beforeEach(() => localStorage.clear())

describe('viditelnost recenzí pro administrátora', () => {
  it('admin vidí i soukromé recenze ostatních, běžný uživatel ne', () => {
    // recenze 6 je soukromá recenze autorky 101
    expect(getReview(6, USER_ID)).toBeNull()
    expect(getReview(6, null)).toBeNull()
    expect(getReview(6, ADMIN_ID)).not.toBeNull()
  })

  it('na stránce podniku jsou pro admina všechny recenze podniku', () => {
    const pro = (id) => getReviewsForPlace(1, id).map((r) => r.idObsahu)
    expect(pro(USER_ID)).not.toContain(6)
    expect(pro(ADMIN_ID)).toContain(6)
  })

  it('admin vidí všechny recenze i v seznamu', () => {
    const count = (id) => getReviews({}, id).length
    expect(count(ADMIN_ID)).toBeGreaterThan(count(USER_ID))
  })

  it('náhled podniku se řídí tím, co smí uživatel vidět', () => {
    localStorage.setItem(
      'reviews',
      JSON.stringify([
        {
          idObsahu: 70, idPodniku: 3, idAutora: 101, autorPrezdivka: 'Jana', hodnoceni: 3,
          text: 'soukromá s fotkou', utrata: 10, datumVytvoreni: '2026-11-01',
          datumNavstevy: '2026-10-31', idViditelnosti: 4, stitky: [], fotky: [{ idFotky: 777 }],
        },
      ])
    )
    expect(getPlace(3, USER_ID).idTitulniFotky).toBeNull()
    expect(getPlace(3, ADMIN_ID).idTitulniFotky).toBe(777)
  })
})
