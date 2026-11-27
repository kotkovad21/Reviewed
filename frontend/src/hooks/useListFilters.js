import { useSearchParams } from 'react-router-dom'

// Filtry seznamů (řazení, typ podniku, štítky) držené v URL, např. /places?order=abc&business=2&tags=Wi-Fi
// Stejně jako původní GET formulář, takže odkazy z hlavičky (/places?business=2) fungují.
export function useListFilters(defaultOrder) {
  const [params, setParams] = useSearchParams()

  const order = params.get('order') ?? defaultOrder
  const business = params.get('business') ?? 'all'
  const tags = params.getAll('tags')

  const update = (mutate) => {
    const next = new URLSearchParams(params)
    mutate(next)
    setParams(next)
  }

  return {
    order,
    business,
    tags,
    setOrder: (value) => update((p) => p.set('order', value)),
    setBusiness: (value) => update((p) => p.set('business', value)),
    addTag: (tag) =>
      update((p) => {
        if (!p.getAll('tags').includes(tag)) p.append('tags', tag)
      }),
    removeTag: (tag) =>
      update((p) => {
        const rest = p.getAll('tags').filter((t) => t !== tag)
        p.delete('tags')
        rest.forEach((t) => p.append('tags', t))
      }),
  }
}
