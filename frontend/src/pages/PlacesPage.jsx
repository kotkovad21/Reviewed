import AsyncState from '../components/AsyncState.jsx'
import FilterBar from '../components/FilterBar.jsx'
import PlaceGridCard from '../components/PlaceGridCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useListFilters } from '../hooks/useListFilters.js'
import { useLookups } from '../hooks/useLookups.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { usePagedList } from '../hooks/usePagedList.js'
import { getPlaces } from '../services/dataService.js'
import savedCss from '../styles/saved.css?inline'

const ORDER_OPTIONS = [
  { value: 'popular', label: 'Nejpopulárnější' },
  { value: 'rating', label: 'Nejlepší hodnocení' },
  { value: 'abc', label: 'Abecedně' },
]

export default function PlacesPage() {
  usePageStyles(savedCss)
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  const filters = useListFilters('popular')
  const lookups = useLookups()

  const list = usePagedList(
    (page) => getPlaces(filters, viewerId, page),
    [filters.order, filters.business, filters.tags, viewerId]
  )

  return (
    <div className="saved-container">
      <h2 className="section-title">Podniky</h2>
      <FilterBar
        filters={filters}
        orderOptions={ORDER_OPTIONS}
        types={lookups.typyPodniku}
        allTags={lookups.stitky}
      />

      <AsyncState loading={list.loading} error={list.error}>
        <section className="saved-section">
          <div id="recenze-container" className="cards-grid">
            {list.items.map((p, i) => (
              <PlaceGridCard key={p.idPodniku} podnik={p} eager={i < 4} />
            ))}
          </div>
          <div className="load-more">
            <button
              id="load-more-btn"
              className="load-more-button"
              disabled={!list.hasMore || list.loadingMore}
              style={!list.hasMore ? { opacity: 0.5, cursor: 'default' } : undefined}
              onClick={list.loadMore}
            >
              {list.hasMore ? 'Načíst další' : 'Všechny podniky načteny'}
            </button>
          </div>
        </section>
      </AsyncState>
    </div>
  )
}
