// Falešný backend: uživatelé a přihlášení jsou uložené v LocalStorage.
// Pozdější náhrada za volání Spring API (/api/login, /api/register).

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
  idUzivatele: 1,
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
