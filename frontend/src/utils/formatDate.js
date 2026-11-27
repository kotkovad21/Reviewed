// '2026-01-28' -> '28. 01. 2026'
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
