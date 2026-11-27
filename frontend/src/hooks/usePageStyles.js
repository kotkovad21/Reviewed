import { useLayoutEffect } from 'react'

// Vloží CSS stránky do <head> jen po dobu, kdy je stránka zobrazená.
// Funguje stejně jako ve Springu, kde se na každé stránce načítal jen její CSS soubor,
// takže se stejné názvy tříd (.card, .filters, main ...) z různých souborů nepřebíjejí.
// Použití: import css from '../styles/saved.css?inline'; usePageStyles(css)
export function usePageStyles(css) {
  useLayoutEffect(() => {
    const el = document.createElement('style')
    el.textContent = css
    document.head.appendChild(el)
    return () => el.remove()
  }, [css])
}
