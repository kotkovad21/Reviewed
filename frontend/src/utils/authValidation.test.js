import { describe, it, expect } from 'vitest'
import { validateLogin, validateRegister } from './authValidation'

describe('validateLogin', () => {
  it('vyžaduje e-mail i heslo', () => {
    const errors = validateLogin({ username: '', password: '' })
    expect(errors.username).toBeDefined()
    expect(errors.password).toBeDefined()
  })

  it('projde s vyplněnými poli', () => {
    expect(validateLogin({ username: 'a@b.cz', password: 'x' })).toEqual({})
  })
})

describe('validateRegister', () => {
  it('odmítne neplatný e-mail', () => {
    const errors = validateRegister({ email: 'abc', prezdivka: 'dani', heslo: 'tajne123' })
    expect(errors.email).toBeDefined()
  })

  it('odmítne krátkou přezdívku a krátké heslo', () => {
    const errors = validateRegister({ email: 'a@b.cz', prezdivka: 'ab', heslo: '123' })
    expect(errors.prezdivka).toBeDefined()
    expect(errors.heslo).toBeDefined()
  })

  it('projde platná data', () => {
    expect(validateRegister({ email: 'a@b.cz', prezdivka: 'dani', heslo: 'tajne123' })).toEqual({})
  })
})
