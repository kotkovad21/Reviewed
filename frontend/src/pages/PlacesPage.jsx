import { useState } from 'react'
import FilterBar from '../components/FilterBar.jsx'
import PlaceGridCard from '../components/PlaceGridCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useListFilters } from '../hooks/useListFilters.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getPlaces, getPlaceTypes, getTags, PAGE_SIZE } from '../services/dataService.js'
import savedCss from '../styles/saved.css?inline'

const ORDER_OPTIONS = [
  { value: 'popular', label: 'Nejpopulárnější' },
  { value: 'rating', label: 'Nejlepší hodnocení' },
  { value: 'abc', label: 'Abecedně' },
]

// Výsledky se po změně filtrů vytvoří znovu (key), takže se počet zobrazených karet vrátí na začátek.
function PlacesResults({ places }) {
  const [limit, setLimit] = useState(PAGE_SIZE)
  const allShown = limit >= places.length

  return (
    <section className="saved-section">
      <div id="recenze-container" className="cards-grid">
        {places.slice(0, limit).map((p) => (
          <PlaceGridCard key={p.idPodniku} podnik={p} />
        ))}
      </div>
      <div className="load-more">
        <button
          id="load-more-btn"
          className="load-more-button"
          disabled={allShown}
          style={allShown ? { opacity: 0.5, cursor: 'default' } : undefined}
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          {allShown ? 'Všechny podniky načteny' : 'Načíst další'}
        </button>
      </div>
    </section>
  )
}

export default function PlacesPage() {
  usePageStyles(savedCss)
  const { user } = useAuth()
  const filters = useListFilters('popular')

  const places = getPlaces(filters, user ? user.idUzivatele : null)
  const resetKey = JSON.stringify([filters.order, filters.business, filters.tags])

  return (
    <div className="saved-container">
      <h2 className="section-title">Podniky</h2>
      <FilterBar
        filters={filters}
        orderOptions={ORDER_OPTIONS}
        types={getPlaceTypes()}
        allTags={getTags()}
      />
      <PlacesResults key={resetKey} places={places} />
    </div>
  )
}
