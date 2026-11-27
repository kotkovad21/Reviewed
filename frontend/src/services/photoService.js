// Fotky: nové fotky se ukládají do LocalStorage jako zmenšené obrázky (data URL),
// každá pod vlastním klíčem. Fotky ze Springu (/image/fotka/{id}) fungují dál.

const KEY = (id) => `photo_${id}`

// Šířky pro zmenšené fotky ze serveru (parametr ?w=). Server obrázek zmenší, takže karta o šířce
// pár stovek pixelů nestahuje několikamegabajtový originál.
export const THUMB_WIDTH = 480 // karty a náhledy
export const DETAIL_WIDTH = 960 // velké fotky na detailu

const withWidth = (url, width) => (width ? `${url}?w=${width}` : url)

// Uloží fotku a vrátí její id
export function savePhoto(dataUrl) {
  const id = Date.now() * 1000 + Math.floor(Math.random() * 1000)
  localStorage.setItem(KEY(id), dataUrl)
  return id
}

// width: požadovaná šířka (jen u fotek ze serveru, fotky z LocalStorage jsou už malé)
export function fotkaUrl(id, width = null) {
  try {
    return localStorage.getItem(KEY(id)) ?? withWidth(`/image/fotka/${id}`, width)
  } catch {
    return withWidth(`/image/fotka/${id}`, width)
  }
}

// Profilová fotka uživatele (nová v LocalStorage nebo ze Springu /image/uzivatel/{id}), jinak výchozí.
// version: změní se po nahrání nové fotky, aby prohlížeč nezobrazil starou ze své paměti.
export function userPhotoUrl(user, version = null) {
  if (user?.profilovaFotkaId) return fotkaUrl(user.profilovaFotkaId)
  if (user?.maFotku) {
    return `/image/uzivatel/${user.idUzivatele}${version === null ? '' : `?v=${version}`}`
  }
  return '/default_pfp.png'
}

// Profilová fotka podniku: nově přidaný podnik má id fotky v LocalStorage (profilovaFotkaId),
// ostatní se načítají ze Springu.
export function podnikFotkaUrl(podnik, width = null) {
  return podnik.profilovaFotkaId
    ? fotkaUrl(podnik.profilovaFotkaId)
    : withWidth(`/image/podnik/${podnik.idPodniku}`, width)
}
