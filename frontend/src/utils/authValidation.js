import { passwordError } from './passwordRules.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLogin({ username, password }) {
  const errors = {}
  if (!username.trim()) errors.username = 'Zadejte e-mail.'
  if (!password) errors.password = 'Zadejte heslo.'
  return errors
}

export function validateRegister({ email, prezdivka, heslo }) {
  const errors = {}
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Zadejte platný e-mail.'
  if (prezdivka.trim().length < 3) errors.prezdivka = 'Přezdívka musí mít alespoň 3 znaky.'
  const chybaHesla = passwordError(heslo)
  if (chybaHesla) errors.heslo = chybaHesla
  return errors
}
