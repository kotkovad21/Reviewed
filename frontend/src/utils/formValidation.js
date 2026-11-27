// Validace formulářů pro přidání recenze a podniku. Vrací objekt s chybami (prázdný = vše v pořádku).

export const REVIEW_TEXT_MAX = 4000

export function validateReviewForm({ idPodniku, text, utrata }) {
  const errors = {}
  if (!idPodniku) errors.idPodniku = 'Vyberte podnik.'
  if (!text.trim()) errors.text = 'Napište text recenze.'
  else if (text.length > REVIEW_TEXT_MAX) errors.text = `Text může mít nejvýše ${REVIEW_TEXT_MAX} znaků.`
  if (utrata !== '' && (Number.isNaN(Number(utrata)) || Number(utrata) < 0)) {
    errors.utrata = 'Útrata musí být číslo od 0 výše.'
  }
  return errors
}

export function validatePlaceForm({ nazev, idTypu, ulice, cisloPopisne, idMesta, psc }) {
  const errors = {}
  if (!nazev.trim()) errors.nazev = 'Zadejte název podniku.'
  if (!idTypu) errors.idTypu = 'Vyberte typ podniku.'
  if (!ulice.trim()) errors.ulice = 'Zadejte ulici.'
  if (!cisloPopisne.trim()) errors.cisloPopisne = 'Zadejte číslo popisné.'
  if (!idMesta) errors.idMesta = 'Vyberte město.'
  if (!/^\d{5}$/.test(psc.trim())) errors.psc = 'PSČ musí mít 5 číslic.'
  return errors
}
