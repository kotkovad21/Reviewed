import { beforeEach, describe, it, expect } from 'vitest'
import { addReview, getTopRatedPlaces, MIN_REVIEWS_FOR_RECOMMENDED } from './mockDataService'

beforeEach(() => localStorage.clear())

const review = (idPodniku, hodnoceni) => ({
  idPodniku: String(idPodniku), datumNavstevy: '', utrata: '', idViditelnosti: 2,
  text: 'Test recenze', hodnoceni, stitky: [], fotky: [],
})
const autor = { idUzivatele: 555, prezdivka: 'Dani' }
const ids = () => getTopRatedPlaces(null).map((p) => p.idPodniku)

describe('getTopRatedPlaces (Doporučujeme)', () => {
  it('nejdřív podniky s dostatkem recenzí, zbytek jen doplní do počtu 3', () => {
    // v ukázkových datech má dost recenzí (2) jen Bar Noir (3), ostatní doplní podle hodnocení
    expect(ids()).toEqual([3, 4, 2])
  })

  it('podnik s jedinou pětihvězdičkovou recenzí nepředběhne podnik s víc recenzemi', () => {
    addReview(review(6, 5), autor) // Chmel: 1 recenze, průměr 5
    expect(ids()[0]).toBe(3) // Bar Noir má 2 recenze
    expect(MIN_REVIEWS_FOR_RECOMMENDED).toBe(2)
  })

  it('podnik, který získá další recenze, se do doporučených probojuje', () => {
    addReview(review(5, 5), autor)
    addReview(review(5, 5), autor) // U Lípy: 2 recenze, průměr 5
    expect(ids()).toEqual([5, 3, 4])
  })

  it('při shodě průměru vyhraje podnik s víc recenzemi', () => {
    addReview(review(5, 5), autor)
    addReview(review(5, 5), autor) // U Lípy: 2× 5
    addReview(review(2, 5), autor) // Roma: 1× 5 + 1× 5 = 2 recenze (jedna ukázková)
    addReview(review(2, 5), autor) // Roma: 3 recenze, průměr 5
    expect(ids().slice(0, 2)).toEqual([2, 5])
  })

  it('vrací nejvýše 3 podniky', () => {
    expect(getTopRatedPlaces(null, 3)).toHaveLength(3)
  })
})
