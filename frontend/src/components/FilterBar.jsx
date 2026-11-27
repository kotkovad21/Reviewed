import { useState } from 'react'

// Filtry nad seznamem (štítky, řazení, typ) - společné pro /places a /reviews.
// "filters" je objekt z useListFilters.
export default function FilterBar({ filters, orderOptions, types, allTags }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <form id="filterForm" onSubmit={(e) => e.preventDefault()}>
      <section className="filters">
        <div className="filter-menu-wrapper">
          <button
            className="filters-button"
            type="button"
            aria-label="Filtrovat podle štítků"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="material-symbols-outlined">filter_list</span>
          </button>

          <div id="tagMenu" className="tag-dropdown" style={{ display: menuOpen ? 'block' : 'none' }}>
            {allTags.map((stitek) => (
              <div
                key={stitek.nazev}
                className="tag-option"
                onClick={() => {
                  filters.addTag(stitek.nazev)
                  setMenuOpen(false)
                }}
              >
                <span>+ {stitek.nazev}</span>
              </div>
            ))}
          </div>
        </div>

        <select
          name="order" aria-label="Řazení" value={filters.order}
          onChange={(e) => filters.setOrder(e.target.value)}
        >
          {orderOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <select
          name="business" aria-label="Typ podniku" value={filters.business}
          onChange={(e) => filters.setBusiness(e.target.value)}
        >
          <option value="all">všechny typy</option>
          {types.map((typ) => (
            <option key={typ.idTypuPodniku} value={String(typ.idTypuPodniku)}>{typ.nazev}</option>
          ))}
        </select>

        {filters.tags.map((tag) => (
          <div className="filter" key={tag}>
            <p className="filter-name">{tag}</p>
            <button
              className="filter-remove" type="button" aria-label={`Odebrat filtr ${tag}`}
              onClick={() => filters.removeTag(tag)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        ))}
      </section>
    </form>
  )
}
