import { EMAIL_MAX, NICKNAME_MAX, NICKNAME_MIN } from './profileValidation.js'
import { passwordError } from './passwordRules.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLogin({ username, password }) {
  const errors = {}
  if (!username.trim()) errors.username = 'Zadejte e-mail.'
  if (!password) errors.password = 'Zadejte heslo.'
  return errors
}

// Limity (přezdívka 3 až 10 znaků, e-mail nejvýše 20) odpovídají sloupcům tabulky UZIVATELE
export function validateRegister({ email, prezdivka, heslo }) {
  const errors = {}
  const mail = email.trim()
  const nick = prezdivka.trim()

  if (!EMAIL_RE.test(mail) || mail.length > EMAIL_MAX) {
    errors.email = `Zadejte platný e-mail (nejvýše ${EMAIL_MAX} znaků).`
  }
  if (nick.length < NICKNAME_MIN || nick.length > NICKNAME_MAX) {
    errors.prezdivka = `Přezdívka musí mít ${NICKNAME_MIN} až ${NICKNAME_MAX} znaků.`
  }
  const chybaHesla = passwordError(heslo)
  if (chybaHesla) errors.heslo = chybaHesla
  return errors
}
