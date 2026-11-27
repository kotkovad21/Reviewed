// Validace úprav profilu a účtu. Stejná pravidla jako na backendu (ProfileApiController) a v databázi
// (délky sloupců: přezdívka 40, jména 120, popis 160, e-mail 80, heslo 80).
import { passwordError } from './passwordRules.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const NICKNAME_MAX = 40
export const BIO_MAX = 160

export function validateProfile({ prezdivka, krestniJmeno, prijmeni, popisProfilu }) {
  const errors = {}
  const nick = (prezdivka ?? '').trim()

  if (nick.length < 3 || nick.length > NICKNAME_MAX) {
    errors.prezdivka = `Přezdívka musí mít 3 až ${NICKNAME_MAX} znaků.`
  }
  if (!(krestniJmeno ?? '').trim() || krestniJmeno.length > 120) {
    errors.krestniJmeno = 'Zadejte křestní jméno (nejvýše 120 znaků).'
  }
  if (!(prijmeni ?? '').trim() || prijmeni.length > 120) {
    errors.prijmeni = 'Zadejte příjmení (nejvýše 120 znaků).'
  }
  if ((popisProfilu ?? '').trim().length > BIO_MAX) {
    errors.popisProfilu = `Popis může mít nejvýše ${BIO_MAX} znaků.`
  }
  return errors
}

export function validateEmailChange({ email, heslo }) {
  const errors = {}
  const value = (email ?? '').trim()

  if (!EMAIL_RE.test(value) || value.length > 80) {
    errors.email = 'Zadejte platný e-mail (nejvýše 80 znaků).'
  }
  if (!heslo) errors.heslo = 'Zadejte své heslo.'
  return errors
}

export function validatePasswordChange({ stareHeslo, noveHeslo, noveHesloZnovu }) {
  const errors = {}

  if (!stareHeslo) errors.stareHeslo = 'Zadejte současné heslo.'
  const chybaHesla = passwordError(noveHeslo)
  if (chybaHesla) {
    errors.noveHeslo = chybaHesla
  } else if (noveHeslo !== noveHesloZnovu) {
    errors.noveHesloZnovu = 'Nová hesla se neshodují.'
  }
  return errors
}
