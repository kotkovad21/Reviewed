import AsyncState from './AsyncState.jsx'
import FilterBar from './FilterBar.jsx'
import ReviewListCard from './ReviewListCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useListFilters } from '../hooks/useListFilters.js'
import { useLookups } from '../hooks/useLookups.js'
import { usePagedList } from '../hooks/usePagedList.js'
import { getReviews } from '../services/dataService.js'

// Společný obsah stránek /reviews (všechny recenze) a /visits (moje recenze)
export default function ReviewsListView({ title, onlyMine = false, zobrazitAutora, orderOptions }) {
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  const filters = useListFilters('latest')
  const lookups = useLookups()

  const list = usePagedList(
    (page) =>
      getReviews(onlyMine ? { ...filters, mine: true, authorId: viewerId } : filters, viewerId, page),
    [filters.order, filters.business, filters.tags, viewerId, onlyMine]
  )

  return (
    <>
      <h2 className="section-title">{title}</h2>
      <FilterBar
        filters={filters}
        orderOptions={orderOptions}
        types={lookups.typyPodniku}
        allTags={lookups.stitky}
      />

      <AsyncState loading={list.loading} error={list.error}>
        <section className="visits">
          <div id="recenze-container" className="cards-grid">
            {list.items.map((r, i) => (
              <ReviewListCard key={r.idObsahu} recenze={r} zobrazitAutora={zobrazitAutora} eager={i < 4} />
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
              {list.hasMore ? 'Načíst další recenze' : 'Všechny recenze načteny'}
            </button>
          </div>
        </section>
      </AsyncState>
    </>
  )
}
