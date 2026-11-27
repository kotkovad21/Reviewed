// Přátelství v LocalStorage: [{ zadatel, prijemce, stav: 'ZADOST' | 'PRIJATO' }]
// Později /api/friends/...
import { getUserById } from './userService.js'

const KEY = 'friendships'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const save = (list) => localStorage.setItem(KEY, JSON.stringify(list))

const between = (f, a, b) =>
  (f.zadatel === a && f.prijemce === b) || (f.zadatel === b && f.prijemce === a)

const toUsers = (ids) => ids.map(getUserById).filter(Boolean)

// 'NONE' | 'FRIENDS' | 'SENT' (odeslal jsem já) | 'RECEIVED' (poslal druhý)
export function getStatus(userId, otherId) {
  const f = load().find((x) => between(x, userId, otherId))
  if (!f) return 'NONE'
  if (f.stav === 'PRIJATO') return 'FRIENDS'
  return f.zadatel === userId ? 'SENT' : 'RECEIVED'
}

export const areFriends = (a, b) => getStatus(a, b) === 'FRIENDS'

export const getFriends = (userId) =>
  toUsers(
    load()
      .filter((f) => f.stav === 'PRIJATO' && (f.zadatel === userId || f.prijemce === userId))
      .map((f) => (f.zadatel === userId ? f.prijemce : f.zadatel))
  )

export const getReceivedRequests = (userId) =>
  toUsers(load().filter((f) => f.stav === 'ZADOST' && f.prijemce === userId).map((f) => f.zadatel))

export const getSentRequests = (userId) =>
  toUsers(load().filter((f) => f.stav === 'ZADOST' && f.zadatel === userId).map((f) => f.prijemce))

// Pošle žádost; pokud už žádost poslal druhý, rovnou se přijme.
export function sendRequest(userId, otherId) {
  const status = getStatus(userId, otherId)
  if (status === 'RECEIVED') return accept(userId, otherId)
  if (status !== 'NONE') return
  save([...load(), { zadatel: userId, prijemce: otherId, stav: 'ZADOST' }])
}

export function accept(userId, fromId) {
  save(
    load().map((f) =>
      f.zadatel === fromId && f.prijemce === userId ? { ...f, stav: 'PRIJATO' } : f
    )
  )
}

// Odmítnutí žádosti, zrušení odeslané žádosti i odebrání přítele (jako /friends/reject)
export function remove(userId, otherId) {
  save(load().filter((f) => !between(f, userId, otherId)))
}
