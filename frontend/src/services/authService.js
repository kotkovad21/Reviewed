// Falešný backend: uživatelé a přihlášení jsou uložené v LocalStorage.
// Pozdější náhrada za volání Spring API (/api/login, /api/register).
import { savePhoto } from './photoService.js'
import {
  validateEmailChange, validatePasswordChange, validateProfile,
} from '../utils/profileValidation.js'

const USERS_KEY = 'users'
const CURRENT_KEY = 'currentUser'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

// Ukázkový administrátor, aby šlo vyzkoušet stránku "Přidat podnik" (roli 2 nebo 3 mají jen admini).
// Přihlášení: admin@reviewed.cz / admin123
const SEED_ADMIN = {
  idUzivatele: 999001, // vysoké id, aby se nepletlo s uživateli z databáze
  email: 'admin@reviewed.cz',
  prezdivka: 'admin',
  heslo: 'admin123',
  krestniJmeno: 'Admin',
  prijmeni: 'Reviewed',
  popisProfilu: 'Správce aplikace.',
  mesto: null,
  idRole: 3,
  datumRegistrace: '2026-01-01',
}

export function getStoredUsers() {
  const stored = read(USERS_KEY, [])
  return stored.some((u) => u.email === SEED_ADMIN.email) ? stored : [SEED_ADMIN, ...stored]
}

export function getCurrentUser() {
  return read(CURRENT_KEY, null)
}

export function register({ email, prezdivka, heslo }) {
  const users = getStoredUsers()
  const errors = {}

  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    errors.email = 'Tento e-mail už je zaregistrovaný.'
  }
  if (users.some((u) => u.prezdivka.toLowerCase() === prezdivka.toLowerCase())) {
    errors.prezdivka = 'Tato přezdívka už je zabraná.'
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  const novy = {
    idUzivatele: Date.now(),
    email,
    prezdivka,
    heslo, // jen pro školní mock; skutečný backend heslo hashuje (BCrypt)
    krestniJmeno: 'Jméno', // stejné výchozí hodnoty jako ve Springu (registerUser)
    prijmeni: 'Příjmení',
    popisProfilu: '',
    mesto: null,
    idRole: 1,
    datumRegistrace: new Date().toISOString().slice(0, 10),
  }
  write(USERS_KEY, [...users, novy])
  return { ok: true }
}

export function login(email, heslo) {
  const users = getStoredUsers()
  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.heslo === heslo
  )
  if (!user) return null

  // do session ukládáme uživatele bez hesla
  const safeUser = { ...user }
  delete safeUser.heslo
  write(CURRENT_KEY, safeUser)
  return safeUser
}

export function logout() {
  localStorage.removeItem(CURRENT_KEY)
}

// ---------- úpravy profilu a účtu (demo verze toho, co dělá ProfileApiController) ----------

// Najde uživatele, použije změnu, uloží ho (i jako přihlášeného) a vrátí ho bez hesla.
function updateStoredUser(userId, change) {
  const users = getStoredUsers()
  const index = users.findIndex((u) => u.idUzivatele === userId)
  if (index === -1) return null

  users[index] = change({ ...users[index] })
  write(USERS_KEY, users)

  const safeUser = { ...users[index] }
  delete safeUser.heslo
  if (read(CURRENT_KEY, null)?.idUzivatele === userId) write(CURRENT_KEY, safeUser)
  return safeUser
}

const OK = { ok: true, errors: {} }
const failed = (errors) => ({ ok: false, errors })
const findUser = (userId) => getStoredUsers().find((u) => u.idUzivatele === userId)

export function updateProfile(userId, data) {
  const errors = validateProfile(data)
  const nick = data.prezdivka.trim()
  const taken = getStoredUsers().some(
    (u) => u.idUzivatele !== userId && u.prezdivka.toLowerCase() === nick.toLowerCase()
  )
  if (!errors.prezdivka && taken) errors.prezdivka = 'Tato přezdívka už je zabraná.'
  if (Object.keys(errors).length > 0) return failed(errors)

  updateStoredUser(userId, (u) => ({
    ...u,
    prezdivka: nick,
    krestniJmeno: data.krestniJmeno.trim(),
    prijmeni: data.prijmeni.trim(),
    popisProfilu: (data.popisProfilu ?? '').trim(),
  }))
  return OK
}

// dataUrl = zmenšená fotka, null = odebrat fotku
export function setProfilePhoto(userId, dataUrl) {
  updateStoredUser(userId, (u) => ({
    ...u,
    profilovaFotkaId: dataUrl ? savePhoto(dataUrl) : null,
    maFotku: dataUrl !== null,
  }))
  return OK
}

export function changeEmail(userId, { email, heslo }) {
  const errors = validateEmailChange({ email, heslo })
  const value = email.trim()
  const current = findUser(userId)

  if (!errors.email && getStoredUsers().some(
    (u) => u.idUzivatele !== userId && u.email.toLowerCase() === value.toLowerCase()
  )) {
    errors.email = 'Tento e-mail už je zaregistrovaný.'
  }
  if (!errors.heslo && current?.heslo !== heslo) errors.heslo = 'Nesprávné heslo.'
  if (Object.keys(errors).length > 0) return failed(errors)

  updateStoredUser(userId, (u) => ({ ...u, email: value }))
  return OK
}

export function changePassword(userId, { stareHeslo, noveHeslo, noveHesloZnovu }) {
  const errors = validatePasswordChange({ stareHeslo, noveHeslo, noveHesloZnovu })
  if (!errors.stareHeslo && findUser(userId)?.heslo !== stareHeslo) {
    errors.stareHeslo = 'Nesprávné současné heslo.'
  }
  if (Object.keys(errors).length > 0) return failed(errors)

  updateStoredUser(userId, (u) => ({ ...u, heslo: noveHeslo }))
  return OK
}

// mesto: { idMesta, nazev }
export function changeCity(userId, mesto) {
  if (!mesto) return failed({ idMesta: 'Vyberte město.' })
  updateStoredUser(userId, (u) => ({ ...u, mesto: { idMesta: mesto.idMesta, nazev: mesto.nazev } }))
  return OK
}
