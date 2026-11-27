// Jediné místo, odkud stránky berou data. Každá funkce vrací Promise.
// Backend dostupný -> data z databáze (apiDataService), jinak ukázková data (mockDataService).
import * as api from './apiDataService.js'
import { callWithFallback } from './dataSource.js'
import * as mockFriends from './friendsService.js'
import * as mock from './mockDataService.js'
import { getSavedIds, isSaved, toggleSaved } from './savedService.js'
import * as mockUsers from './userService.js'

export const PAGE_SIZE = 12 // stejně jako ve Spring controlleru

const paginate = (list, page) => ({
  items: list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
  hasMore: (page + 1) * PAGE_SIZE < list.length,
})

// ---------- podniky a recenze ----------

export const getLookups = () =>
  callWithFallback(
    () => api.getLookups(),
    () => ({
      typyPodniku: mock.getPlaceTypes(),
      stitky: mock.getTags(),
      viditelnosti: mock.getVisibilities(),
      mesta: mock.getCities(),
    })
  )

// Úvodní stránka: 3 nejlépe hodnocené podniky + 6 nejnovějších recenzí
export const getHome = (viewerId = null) =>
  callWithFallback(
    () => api.getHome(),
    () => ({
      podniky: mock.getTopRatedPlaces(viewerId),
      recenze: mock.getRecentReviews(viewerId),
    })
  )

// Vrací { items, hasMore } pro tlačítko "Načíst další"
export const getPlaces = (filters, viewerId = null, page = 0) =>
  callWithFallback(
    () => api.getPlaces(filters, page),
    () => paginate(mock.getPlaces(filters, viewerId), page)
  )

// Detail podniku včetně příznaku "ulozeno" pro přihlášeného
export const getPlace = (id, viewerId = null) =>
  callWithFallback(
    () => api.getPlace(id),
    () => {
      const place = mock.getPlace(id, viewerId)
      return place && { ...place, ulozeno: viewerId !== null && isSaved(viewerId, id) }
    }
  )

export const getReviewsForPlace = (placeId, viewerId = null) =>
  callWithFallback(
    () => api.getReviewsForPlace(placeId),
    () => mock.getReviewsForPlace(placeId, viewerId)
  )

// filters.mine = jen moje recenze (stránka Moje recenze, potřebuje přihlášení)
export const getReviews = (filters, viewerId = null, page = 0) =>
  callWithFallback(
    () => (filters.mine ? api.getMyReviews(filters, page) : api.getReviews(filters, page)),
    () => paginate(mock.getReviews(filters, viewerId), page)
  )

export const getReview = (id, viewerId = null) =>
  callWithFallback(
    () => api.getReview(id),
    () => mock.getReview(id, viewerId)
  )

export const deleteReview = (id) =>
  callWithFallback(
    () => api.deleteReview(id),
    () => mock.deleteReview(id)
  )

export const updateReviewVisibility = (id, idViditelnosti) =>
  callWithFallback(
    () => api.updateReviewVisibility(id, idViditelnosti),
    () => mock.updateReviewVisibility(id, idViditelnosti)
  )

// ---------- přidání recenze a podniku ----------

// Podniky pro výběr ve formuláři recenze
export const getPlaceOptions = () =>
  callWithFallback(
    () => api.getPlaceOptions(),
    () => mock.getAllPlaces()
  )

// Uloží recenzi s fotkami. data.stitky jsou objekty { idStitku, nazev }, data.fotky data URL.
// Při chybě validace na serveru vyhodí ApiError se zprávou pro uživatele.
export const addReview = (data, author) =>
  callWithFallback(
    () => api.createReview(data),
    () => mock.addReview(data, author)
  )

// Přidá podnik (jen admin)
export const addPlace = (data) =>
  callWithFallback(
    () => api.createPlace(data),
    () => mock.addPlace(data)
  )

// ---------- uživatelé ----------

// Veřejný profil: { idUzivatele, prezdivka, popisProfilu, maFotku } nebo null
export const getUserProfile = (id) =>
  callWithFallback(
    () => api.getUser(id),
    () => {
      const user = mockUsers.getUserById(id)
      return user && {
        idUzivatele: user.idUzivatele,
        prezdivka: user.prezdivka,
        popisProfilu: user.popisProfilu,
        maFotku: user.maFotku,
        profilovaFotkaId: user.profilovaFotkaId,
      }
    }
  )

// asPublic = recenze tak, jak je vidí nepřihlášený návštěvník (náhled vlastního veřejného profilu)
export const getReviewsByAuthor = (authorId, viewerId = null, { asPublic = false } = {}) =>
  callWithFallback(
    () => api.getUserReviews(authorId, asPublic),
    () => mock.getReviews({ order: 'latest', authorId }, asPublic ? null : viewerId)
  )

// ---------- přátelé ----------

// { pratele, zadosti, odeslane } (seznamy uživatelů)
export const getFriends = (userId) =>
  callWithFallback(
    () => api.getFriends(),
    () => ({
      pratele: mockFriends.getFriends(userId),
      zadosti: mockFriends.getReceivedRequests(userId),
      odeslane: mockFriends.getSentRequests(userId),
    })
  )

// [{ uzivatel, stav }], stav: NONE | FRIENDS | SENT | RECEIVED
export const searchUsers = (query, userId) =>
  callWithFallback(
    () => api.searchUsers(query),
    () =>
      mockUsers.searchUsers(query, userId).map((uzivatel) => ({
        uzivatel,
        stav: mockFriends.getStatus(userId, uzivatel.idUzivatele),
      }))
  )

export const getFriendStatus = (userId, otherId) =>
  callWithFallback(
    () => api.getFriendStatus(otherId),
    () => mockFriends.getStatus(userId, otherId)
  )

export const sendFriendRequest = (userId, otherId) =>
  callWithFallback(
    () => api.sendFriendRequest(otherId),
    () => mockFriends.sendRequest(userId, otherId)
  )

export const acceptFriend = (userId, otherId) =>
  callWithFallback(
    () => api.acceptFriend(otherId),
    () => mockFriends.accept(userId, otherId)
  )

// Odmítnutí žádosti, zrušení odeslané žádosti i odebrání přítele
export const removeFriend = (userId, otherId) =>
  callWithFallback(
    () => api.removeFriend(otherId),
    () => mockFriends.remove(userId, otherId)
  )

// ---------- uložené podniky ----------

export const getSavedPlaces = (userId) =>
  callWithFallback(
    () => api.getSaved(),
    () => mock.getPlacesByIds(getSavedIds(userId), userId)
  )

// Přepne uložení a vrátí nový stav (true = uloženo)
export const toggleSavedPlace = (userId, placeId) =>
  callWithFallback(
    () => api.toggleSaved(placeId),
    () => toggleSaved(userId, placeId)
  )
