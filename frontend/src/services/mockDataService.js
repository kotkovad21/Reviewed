// Ukázková data (režim Demo): čte data z mockData.js a recenze a podniky ukládá do LocalStorage.
// Používá se, když backend není dostupný (viz dataService.js, který si vybírá mezi API a tímto souborem).
import {
  podniky as seedPodniky,
  recenze as seedRecenze,
  mesta,
  typyPodniku,
  stitky,
  viditelnosti,
} from '../data/mockData.js'
import { getStoredUsers } from './authService.js'
import { areFriends } from './friendsService.js'
import { savePhoto } from './photoService.js'

export const PAGE_SIZE = 4
const REVIEWS_KEY = 'reviews'
const PLACES_KEY = 'customPlaces'

// ---------- úložiště podniků (ukázkové + přidané adminem) ----------

function loadCustomPlaces() {
  try {
    const raw = localStorage.getItem(PLACES_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const loadPlaces = () => [...seedPodniky, ...loadCustomPlaces()]

// ---------- úložiště recenzí ----------

function loadReviews() {
  try {
    const raw = localStorage.getItem(REVIEWS_KEY)
    return raw ? JSON.parse(raw) : seedRecenze
  } catch {
    return seedRecenze
  }
}

function saveReviews(list) {
  localStorage.setItem(REVIEWS_KEY, JSON.stringify(list))
}

// ---------- pomocné funkce ----------

// Admin (role 2 nebo 3) vidí všechny recenze, jako na backendu.
function isAdmin(viewerId) {
  if (viewerId === null) return false
  const user = getStoredUsers().find((u) => u.idUzivatele === viewerId)
  return user !== undefined && (user.idRole === 2 || user.idRole === 3)
}

// Veřejné a anonymní recenze vidí každý, "Pouze přátelé" autor a jeho přátelé, "Pouze já" jen autor.
function canSee(review, viewerId) {
  if (review.idViditelnosti === 1 || review.idViditelnosti === 2) return true
  if (viewerId === null) return false
  if (isAdmin(viewerId)) return true
  if (review.idAutora === viewerId) return true
  return review.idViditelnosti === 3 && areFriends(viewerId, review.idAutora)
}

// Doplní k recenzi podnik, viditelnost a jméno autora (pro cizí anonymní recenzi "Anonym").
function enrich(review, viewerId, places) {
  const anonym = review.idViditelnosti === 1 && review.idAutora !== viewerId
  return {
    ...review,
    podnik: places.find((p) => p.idPodniku === review.idPodniku),
    viditelnost: viditelnosti.find((v) => v.idViditelnosti === review.idViditelnosti),
    autor: anonym ? 'Anonym' : review.autorPrezdivka,
    idTitulniFotky: review.fotky.length > 0 ? review.fotky[0].idFotky : null,
  }
}

function visibleReviews(viewerId) {
  const places = loadPlaces()
  return loadReviews()
    .filter((r) => canSee(r, viewerId))
    .map((r) => enrich(r, viewerId, places))
}

function matchesFilters({ business = 'all', tags = [] }, idTypu, stitkyList) {
  const typeOk = business === 'all' || String(idTypu) === business
  const tagsOk = tags.every((tag) => stitkyList.some((s) => s.nazev === tag))
  return typeOk && tagsOk
}

function average(reviews) {
  if (reviews.length === 0) return 0
  return reviews.reduce((sum, r) => sum + r.hodnoceni, 0) / reviews.length
}

const byName = (a, b) => a.localeCompare(b, 'cs')

// ---------- číselníky ----------

export const getPlaceTypes = () => typyPodniku
export const getTags = () => stitky
export const getCities = () => mesta
export const getVisibilities = () => viditelnosti

// Všechny podniky bez statistik (pro výběr podniku ve formuláři recenze)
export const getAllPlaces = () => loadPlaces()

// ---------- podniky ----------

export function getPlaces(filters = {}, viewerId = null) {
  const reviews = visibleReviews(viewerId)

  const list = loadPlaces()
    .filter((p) => matchesFilters(filters, p.typPodniku.idTypuPodniku, p.stitky))
    .map((p) => {
      const placeReviews = reviews.filter((r) => r.idPodniku === p.idPodniku)
      const withPhoto = placeReviews.find((r) => r.idTitulniFotky !== null)
      return {
        ...p,
        pocetRecenzi: placeReviews.length,
        prumer: average(placeReviews),
        idTitulniFotky: withPhoto ? withPhoto.idTitulniFotky : null,
      }
    })

  switch (filters.order) {
    case 'rating':
      return list.sort((a, b) => b.prumer - a.prumer)
    case 'abc':
      return list.sort((a, b) => byName(a.nazev, b.nazev))
    default: // popular
      return list.sort((a, b) => b.pocetRecenzi - a.pocetRecenzi)
  }
}

export function getPlace(id, viewerId = null) {
  return getPlaces({}, viewerId).find((p) => p.idPodniku === id) ?? null
}

// Podniky podle seznamu id, v pořadí tohoto seznamu (uložené podniky)
export function getPlacesByIds(ids, viewerId = null) {
  const places = getPlaces({}, viewerId)
  return ids.map((id) => places.find((p) => p.idPodniku === id)).filter(Boolean)
}

// Kolik recenzí musí podnik mít, aby se mohl objevit mezi doporučenými (stejně jako na backendu)
export const MIN_REVIEWS_FOR_RECOMMENDED = 2

// Sekce "Doporučujeme" na úvodní stránce: podniky s nejlepším hodnocením, ale jen ty s dostatkem recenzí.
// Při shodě hodnocení vyhraje podnik s víc recenzemi, pak novější. Kdyby jich bylo méně než count,
// doplní se nejlépe hodnocenými ze zbytku.
export function getTopRatedPlaces(viewerId = null, count = 3) {
  const best = (a, b) =>
    b.prumer - a.prumer || b.pocetRecenzi - a.pocetRecenzi || b.idPodniku - a.idPodniku

  const places = getPlaces({}, viewerId)
  const enough = places.filter((p) => p.pocetRecenzi >= MIN_REVIEWS_FOR_RECOMMENDED).sort(best)
  const rest = places.filter((p) => p.pocetRecenzi < MIN_REVIEWS_FOR_RECOMMENDED).sort(best)

  return [...enough, ...rest].slice(0, count)
}

// ---------- recenze ----------

// filters.authorId: jen recenze jednoho autora (Moje recenze, veřejný profil).
// Cizí anonymní recenze se u autora nezobrazí, aby se neprozradil.
export function getReviews(filters = {}, viewerId = null) {
  const list = visibleReviews(viewerId)
    .filter((r) => matchesFilters(filters, r.podnik.typPodniku.idTypuPodniku, r.stitky))
    .filter(
      (r) =>
        filters.authorId === undefined ||
        (r.idAutora === filters.authorId &&
          (r.idViditelnosti !== 1 || viewerId === filters.authorId))
    )

  switch (filters.order) {
    case 'rating':
      return list.sort((a, b) => b.hodnoceni - a.hodnoceni)
    case 'abc':
      return list.sort((a, b) => byName(a.podnik.nazev, b.podnik.nazev))
    default: // latest
      return list.sort((a, b) => b.datumVytvoreni.localeCompare(a.datumVytvoreni))
  }
}

export const getRecentReviews = (viewerId = null, count = 6) =>
  getReviews({ order: 'latest' }, viewerId).slice(0, count)

export const getReviewsForPlace = (placeId, viewerId = null) =>
  getReviews({ order: 'latest' }, viewerId).filter((r) => r.idPodniku === placeId)

export function getReview(id, viewerId = null) {
  return visibleReviews(viewerId).find((r) => r.idObsahu === id) ?? null
}

export function deleteReview(id) {
  saveReviews(loadReviews().filter((r) => r.idObsahu !== id))
}

export function updateReviewVisibility(id, idViditelnosti) {
  saveReviews(loadReviews().map((r) => (r.idObsahu === id ? { ...r, idViditelnosti } : r)))
}

const today = () => new Date().toISOString().slice(0, 10)
const nextId = (items, key) => items.reduce((max, item) => Math.max(max, item[key]), 0) + 1

// Přidá recenzi (ve Springu POST /insert). data.fotky jsou zmenšené fotky jako data URL.
export function addReview(data, author) {
  const reviews = loadReviews()
  const nova = {
    idObsahu: nextId(reviews, 'idObsahu'),
    idPodniku: Number(data.idPodniku),
    idAutora: author.idUzivatele,
    autorPrezdivka: author.prezdivka,
    hodnoceni: data.hodnoceni,
    text: data.text.trim(),
    utrata: data.utrata === '' ? null : Number(data.utrata),
    datumVytvoreni: today(),
    datumNavstevy: data.datumNavstevy || today(),
    idViditelnosti: Number(data.idViditelnosti),
    // štítek může být text, nebo objekt { idStitku, nazev } z číselníku
    stitky: data.stitky.map((s) => ({ nazev: typeof s === 'string' ? s : s.nazev })),
    fotky: data.fotky.map((url) => ({ idFotky: savePhoto(url) })),
  }
  saveReviews([...reviews, nova])
  return nova
}

// Přidá podnik (ve Springu POST /admin/addPlace, jen pro adminy)
export function addPlace(data) {
  const custom = loadCustomPlaces()
  const novy = {
    idPodniku: nextId(loadPlaces(), 'idPodniku'),
    nazev: data.nazev.trim(),
    popis: data.popis.trim(),
    typPodniku: typyPodniku.find((t) => t.idTypuPodniku === Number(data.idTypu)),
    telefon: data.telefon.trim(),
    urlWebu: data.urlWebu.trim(),
    oteviraciDoba: data.oteviraciDoba.trim(),
    adresa: {
      ulice: data.ulice.trim(),
      cisloPopisne: data.cisloPopisne.trim(),
      mesto: mesta.find((m) => m.idMesta === Number(data.idMesta)),
      psc: data.psc.trim(),
    },
    stitky: [],
    profilovaFotka: data.profilovaFotka !== null,
    profilovaFotkaId: data.profilovaFotka ? savePhoto(data.profilovaFotka) : null,
  }
  localStorage.setItem(PLACES_KEY, JSON.stringify([...custom, novy]))
  return novy
}
