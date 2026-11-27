// Přihlášení a registrace. Backend dostupný -> skutečný účet z databáze (session cookie),
// jinak ukázkový účet v LocalStorage (authService.js).
import * as api from './apiDataService.js'
import * as mockAuth from './authService.js'
import { callWithFallback } from './dataSource.js'

// Aktuálně přihlášený uživatel, nebo null
export const fetchCurrentUser = () =>
  callWithFallback(
    () => api.getMe(),
    () => mockAuth.getCurrentUser()
  )

// Vrací uživatele, nebo null při špatném e-mailu či heslu
export const login = (email, heslo) =>
  callWithFallback(
    () => api.login(email, heslo),
    () => mockAuth.login(email, heslo)
  )

export const logout = () =>
  callWithFallback(
    () => api.logout(),
    () => mockAuth.logout()
  )

// Vrací { ok, errors }
export const register = (data) =>
  callWithFallback(
    () => api.register(data),
    () => mockAuth.register(data)
  )

// ---------- úprava profilu a účtu (vše vrací { ok, errors }, errors je objekt { pole: text }) ----------

// data: { prezdivka, popisProfilu, krestniJmeno, prijmeni }
export const updateProfile = (userId, data) =>
  callWithFallback(
    () => api.updateProfile(data),
    () => mockAuth.updateProfile(userId, data)
  )

// dataUrl = nová fotka (zmenšená), null = odebrat
export const setProfilePhoto = (userId, dataUrl) =>
  callWithFallback(
    () => (dataUrl ? api.uploadProfilePhoto(dataUrl) : api.removeProfilePhoto()),
    () => mockAuth.setProfilePhoto(userId, dataUrl)
  )

// data: { email, heslo } (heslo = aktuální heslo)
export const changeEmail = (userId, data) =>
  callWithFallback(
    () => api.changeEmail(data),
    () => mockAuth.changeEmail(userId, data)
  )

// data: { stareHeslo, noveHeslo, noveHesloZnovu }
export const changePassword = (userId, data) =>
  callWithFallback(
    () => api.changePassword(data),
    () => mockAuth.changePassword(userId, data)
  )

// mesto: { idMesta, nazev } z číselníku
export const changeCity = (userId, mesto) =>
  callWithFallback(
    () => api.changeCity(mesto?.idMesta),
    () => mockAuth.changeCity(userId, mesto)
  )
