// Validace úprav profilu a účtu. Stejná pravidla jako na backendu (ProfileApiController) a v databázi.
// Limity jsou skutečné délky sloupců tabulky UZIVATELE ve znacích: přezdívka 10, jména 30, popis 40, e-mail 20.
import { passwordError } from './passwordRules.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const NICKNAME_MIN = 3
export const NICKNAME_MAX = 10
export const NAME_MAX = 30
export const BIO_MAX = 40
export const EMAIL_MAX = 20

export function validateProfile({ prezdivka, krestniJmeno, prijmeni, popisProfilu }) {
  const errors = {}
  const nick = (prezdivka ?? '').trim()

  if (nick.length < NICKNAME_MIN || nick.length > NICKNAME_MAX) {
    errors.prezdivka = `Přezdívka musí mít ${NICKNAME_MIN} až ${NICKNAME_MAX} znaků.`
  }
  if (!(krestniJmeno ?? '').trim() || krestniJmeno.trim().length > NAME_MAX) {
    errors.krestniJmeno = `Zadejte křestní jméno (nejvýše ${NAME_MAX} znaků).`
  }
  if (!(prijmeni ?? '').trim() || prijmeni.trim().length > NAME_MAX) {
    errors.prijmeni = `Zadejte příjmení (nejvýše ${NAME_MAX} znaků).`
  }
  if ((popisProfilu ?? '').trim().length > BIO_MAX) {
    errors.popisProfilu = `Popis může mít nejvýše ${BIO_MAX} znaků.`
  }
  return errors
}

export function validateEmailChange({ email, heslo }) {
  const errors = {}
  const value = (email ?? '').trim()

  if (!EMAIL_RE.test(value) || value.length > EMAIL_MAX) {
    errors.email = `Zadejte platný e-mail (nejvýše ${EMAIL_MAX} znaků).`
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
