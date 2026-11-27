import { describe, it, expect } from 'vitest'
import { passwordError } from './passwordRules'
import { validateRegister } from './authValidation'
import { validatePasswordChange } from './profileValidation'

describe('pravidla pro heslo', () => {
  it('přijme heslo o 6 až 72 bajtech', () => {
    expect(passwordError('abcdef')).toBeNull()
    expect(passwordError('a'.repeat(72))).toBeNull()
  })

  it('odmítne krátké nebo prázdné heslo', () => {
    expect(passwordError('abcde')).toMatch(/alespoň 6/)
    expect(passwordError('')).toMatch(/alespoň 6/)
    expect(passwordError(null)).toMatch(/alespoň 6/)
  })

  it('odmítne heslo delší než 72 bajtů (BCrypt)', () => {
    expect(passwordError('a'.repeat(73))).toMatch(/příliš dlouhé/)
  })

  it('počítá bajty, ne znaky: znaky s diakritikou mají 2 bajty', () => {
    expect(passwordError('ž'.repeat(36))).toBeNull() // 72 bajtů
    expect(passwordError('ž'.repeat(37))).toMatch(/příliš dlouhé/) // 74 bajtů, přitom jen 37 znaků
  })

  it('stejné pravidlo platí při registraci i při změně hesla', () => {
    const dlouhe = 'a'.repeat(73)
    expect(validateRegister({ email: 'a@b.cz', prezdivka: 'dani', heslo: dlouhe }).heslo).toBeDefined()
    expect(
      validatePasswordChange({ stareHeslo: 'x', noveHeslo: dlouhe, noveHesloZnovu: dlouhe }).noveHeslo
    ).toBeDefined()
  })
})
