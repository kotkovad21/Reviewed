// Veřejné údaje o uživatelích (ukázkoví + zaregistrovaní z LocalStorage). Bez hesel.
import { uzivatele as seedUsers } from '../data/mockData.js'
import { getStoredUsers } from './authService.js'

function toPublic(u) {
  return {
    idUzivatele: u.idUzivatele,
    prezdivka: u.prezdivka,
    email: u.email,
    krestniJmeno: u.krestniJmeno ?? 'Jméno',
    prijmeni: u.prijmeni ?? 'Příjmení',
    popisProfilu: u.popisProfilu ?? '',
    maFotku: Boolean(u.profilovaFotkaId),
    profilovaFotkaId: u.profilovaFotkaId ?? null,
    mesto: u.mesto ?? null,
    datumRegistrace: u.datumRegistrace,
  }
}

export const getUsers = () => [...seedUsers, ...getStoredUsers()].map(toPublic)

export const getUserById = (id) => getUsers().find((u) => u.idUzivatele === id) ?? null

// Hledání podle části přezdívky (bez ohledu na velikost písmen)
export function searchUsers(query, excludeId = null) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return getUsers().filter(
    (u) => u.idUzivatele !== excludeId && u.prezdivka.toLowerCase().includes(q)
  )
}
