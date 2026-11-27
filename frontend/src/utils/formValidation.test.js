import { describe, it, expect } from 'vitest'
import { validateReviewForm, validatePlaceForm } from './formValidation'

describe('validateReviewForm', () => {
  it('vyžaduje podnik a text', () => {
    const errors = validateReviewForm({ idPodniku: '', text: '   ', utrata: '' })
    expect(errors.idPodniku).toBeDefined()
    expect(errors.text).toBeDefined()
  })

  it('odmítne zápornou útratu', () => {
    expect(validateReviewForm({ idPodniku: '1', text: 'ok', utrata: '-5' }).utrata).toBeDefined()
  })

  it('projde platná data', () => {
    expect(validateReviewForm({ idPodniku: '1', text: 'Dobré', utrata: '120' })).toEqual({})
  })
})

describe('validatePlaceForm', () => {
  const ok = {
    nazev: 'Kavárna', idTypu: '1', ulice: 'Dlouhá', cisloPopisne: '5', idMesta: '2', psc: '12345',
  }

  it('projde platná data', () => {
    expect(validatePlaceForm(ok)).toEqual({})
  })

  it('odmítne PSČ, které nemá 5 číslic', () => {
    expect(validatePlaceForm({ ...ok, psc: '12a' }).psc).toBeDefined()
  })

  it('vyžaduje název a adresu', () => {
    const errors = validatePlaceForm({ ...ok, nazev: '', ulice: '' })
    expect(errors.nazev).toBeDefined()
    expect(errors.ulice).toBeDefined()
  })
})
