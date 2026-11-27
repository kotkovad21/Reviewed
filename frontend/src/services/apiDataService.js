// Data ze Spring Boot backendu (REST API, balíček com.kotkova.reviewed.api).
// Odpovědi mají stejný tvar jako ukázková data v mockData.js, takže stránky mezi zdroji nerozlišují.
import { dataUrlToBlob } from '../utils/imageUtils.js'
import { ApiError, apiGet, apiSend, apiSendForm } from './httpClient.js'

// ---------- číselníky, podniky, recenze ----------

export const getLookups = () => apiGet('/api/lookups')

export const getHome = () => apiGet('/api/home')

export const getPlaces = ({ order, business, tags }, page) =>
  apiGet('/api/places', { order, business, tags, page })

export const getPlace = (id) => apiGet(`/api/places/${id}`)

export const getReviewsForPlace = (placeId) => apiGet(`/api/places/${placeId}/reviews`)

// Řazení (order) původní stránka /reviews nepoužívá, proto se neposílá.
export const getReviews = ({ business, tags }, page) =>
  apiGet('/api/reviews', { business, tags, page })

export const getMyReviews = ({ business, tags }, page) =>
  apiGet('/api/reviews/mine', { business, tags, page })

export const getReview = (id) => apiGet(`/api/reviews/${id}`)

export const deleteReview = (id) => apiSend('DELETE', `/api/reviews/${id}`)

export const updateReviewVisibility = (id, idViditelnosti) =>
  apiSend('PUT', `/api/reviews/${id}/visibility`, { idViditelnosti })

// ---------- přidání recenze a podniku ----------

// Všechny podniky pro výběr ve formuláři recenze
export const getPlaceOptions = () => apiGet('/api/places/options')

function failIfRejected(res, fallbackMessage) {
  if (!res.ok) throw new ApiError(res.status, res.data?.error ?? fallbackMessage)
  return res.data
}

// data.stitky jsou objekty { idStitku, nazev } z číselníku, data.fotky zmenšené fotky jako data URL
export async function createReview(data) {
  const form = new FormData()
  form.set('idPodniku', data.idPodniku)
  form.set('text', data.text)
  form.set('hodnoceni', data.hodnoceni)
  form.set('idViditelnosti', data.idViditelnosti)
  if (data.datumNavstevy) form.set('datumNavstevy', data.datumNavstevy)
  if (data.utrata !== '') form.set('utrata', data.utrata)
  data.stitky.forEach((s) => form.append('stitky', s.idStitku))
  data.fotky.forEach((url, i) => form.append('fotky', dataUrlToBlob(url), `foto${i + 1}.jpg`))

  const res = await apiSendForm('POST', '/api/reviews', form)
  return failIfRejected(res, 'Recenzi se nepodařilo uložit.')
}

export async function createPlace(data) {
  const form = new FormData()
  const fields = [
    'nazev', 'idTypu', 'telefon', 'urlWebu', 'oteviraciDoba', 'popis',
    'ulice', 'cisloPopisne', 'idMesta', 'psc',
  ]
  fields.forEach((name) => form.set(name, data[name]))
  if (data.profilovaFotka) form.set('fotka', dataUrlToBlob(data.profilovaFotka), 'podnik.jpg')

  const res = await apiSendForm('POST', '/api/places', form)
  return failIfRejected(res, 'Podnik se nepodařilo přidat.')
}

// ---------- uživatelé a přihlášení ----------

export const getMe = () => apiGet('/api/me')

// Vrací přihlášeného uživatele, nebo null při špatném e-mailu či heslu
export async function login(email, heslo) {
  const res = await apiSend('POST', '/api/login', { email, heslo })
  return res.ok ? res.data : null
}

export const logout = () => apiSend('POST', '/api/logout')

// Vrací { ok, errors } (errors: email, prezdivka, heslo)
export async function register({ email, prezdivka, heslo }) {
  const res = await apiSend('POST', '/api/register', { email, prezdivka, heslo })
  return { ok: res.ok, errors: res.data?.errors ?? {} }
}

export const getUser = (id) => apiGet(`/api/users/${id}`)

// asPublic: recenze tak, jak je vidí nepřihlášený návštěvník (autor si prohlíží svůj veřejný profil)
export const getUserReviews = (id, asPublic = false) =>
  apiGet(`/api/users/${id}/reviews`, { verejne: asPublic ? true : undefined })

// ---------- úprava profilu a účtu (všechny vrací { ok, errors }) ----------

function toResult(res) {
  return res.ok
    ? { ok: true, errors: {} }
    : { ok: false, errors: res.data?.errors ?? { obecna: 'Změnu se nepodařilo uložit.' } }
}

export const updateProfile = async (data) => toResult(await apiSend('PUT', '/api/me/profile', data))

export const changeEmail = async (data) => toResult(await apiSend('PUT', '/api/me/email', data))

export const changePassword = async ({ stareHeslo, noveHeslo }) =>
  toResult(await apiSend('PUT', '/api/me/password', { stareHeslo, noveHeslo }))

export const changeCity = async (idMesta) => toResult(await apiSend('PUT', '/api/me/city', { idMesta }))

// dataUrl = zmenšená fotka (JPEG)
export async function uploadProfilePhoto(dataUrl) {
  const form = new FormData()
  form.set('fotka', dataUrlToBlob(dataUrl), 'profil.jpg')
  return toResult(await apiSendForm('POST', '/api/me/photo', form))
}

export const removeProfilePhoto = async () => toResult(await apiSend('DELETE', '/api/me/photo'))

// ---------- přátelé ----------

export const getFriends = () => apiGet('/api/friends')

export const searchUsers = (query) => apiGet('/api/friends/search', { q: query })

export async function getFriendStatus(otherId) {
  const res = await apiGet(`/api/friends/status/${otherId}`)
  return res ? res.stav : 'NONE'
}

export const sendFriendRequest = (otherId) => apiSend('POST', `/api/friends/${otherId}/request`)

export const acceptFriend = (otherId) => apiSend('POST', `/api/friends/${otherId}/accept`)

export const removeFriend = (otherId) => apiSend('POST', `/api/friends/${otherId}/remove`)

// ---------- uložené podniky ----------

export const getSaved = () => apiGet('/api/saved')

export async function toggleSaved(placeId) {
  const res = await apiSend('POST', `/api/places/${placeId}/save`)
  return Boolean(res.data?.saved)
}
