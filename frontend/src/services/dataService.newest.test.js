import { beforeEach, describe, it, expect } from 'vitest'
import { addReview, getNewestPlaces } from './dataService'

beforeEach(() => localStorage.clear())

describe('getNewestPlaces', () => {
  it('vrací nejvýše 3 nejnovější podniky (od nejvyššího id)', () => {
    const ids = getNewestPlaces(null).map((p) => p.idPodniku)
    expect(ids).toEqual([6, 5, 4])
  })

  it('pořadí se nemění přidáním recenze', () => {
    addReview(
      {
        idPodniku: '1', datumNavstevy: '', utrata: '', idViditelnosti: 2,
        text: 'Nová recenze', hodnoceni: 5, stitky: [], fotky: [],
      },
      { idUzivatele: 555, prezdivka: 'Dani' }
    )
    expect(getNewestPlaces(null).map((p) => p.idPodniku)).toEqual([6, 5, 4])
  })
})
