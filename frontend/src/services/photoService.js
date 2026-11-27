// Fotky: nové fotky se ukládají do LocalStorage jako zmenšené obrázky (data URL),
// každá pod vlastním klíčem. Fotky ze Springu (/image/fotka/{id}) fungují dál.

const KEY = (id) => `photo_${id}`

// Uloží fotku a vrátí její id
export function savePhoto(dataUrl) {
  const id = Date.now() * 1000 + Math.floor(Math.random() * 1000)
  localStorage.setItem(KEY(id), dataUrl)
  return id
}

export function fotkaUrl(id) {
  try {
    return localStorage.getItem(KEY(id)) ?? `/image/fotka/${id}`
  } catch {
    return `/image/fotka/${id}`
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
export function podnikFotkaUrl(podnik) {
  return podnik.profilovaFotkaId
    ? fotkaUrl(podnik.profilovaFotkaId)
    : `/image/podnik/${podnik.idPodniku}`
}
