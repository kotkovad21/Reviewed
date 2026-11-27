// Uložené podniky jednotlivých uživatelů (LocalStorage). Později /api/places/{id}/save.

const key = (userId) => `saved_${userId}`

export function getSavedIds(userId) {
  try {
    const raw = localStorage.getItem(key(userId))
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export const isSaved = (userId, placeId) => getSavedIds(userId).includes(placeId)

// Přepne uložení a vrátí nový stav (true = uloženo)
export function toggleSaved(userId, placeId) {
  const ids = getSavedIds(userId)
  const saved = !ids.includes(placeId)
  const next = saved ? [...ids, placeId] : ids.filter((id) => id !== placeId)
  localStorage.setItem(key(userId), JSON.stringify(next))
  return saved
}
