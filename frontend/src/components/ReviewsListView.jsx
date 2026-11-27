import { useState } from 'react'
import FilterBar from './FilterBar.jsx'
import ReviewListCard from './ReviewListCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useListFilters } from '../hooks/useListFilters.js'
import { getReviews, getPlaceTypes, getTags, PAGE_SIZE } from '../services/dataService.js'

function ReviewsResults({ reviews, zobrazitAutora }) {
  const [limit, setLimit] = useState(PAGE_SIZE)
  const allShown = limit >= reviews.length

  return (
    <section className="visits">
      <div id="recenze-container" className="cards-grid">
        {reviews.slice(0, limit).map((r) => (
          <ReviewListCard key={r.idObsahu} recenze={r} zobrazitAutora={zobrazitAutora} />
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
          {allShown ? 'Všechny recenze načteny' : 'Načíst další recenze'}
        </button>
      </div>
    </section>
  )
}

// Společný obsah stránek /reviews (všechny recenze) a /visits (moje recenze)
export default function ReviewsListView({ title, onlyMine = false, zobrazitAutora, orderOptions }) {
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  const filters = useListFilters('latest')

  const query = onlyMine ? { ...filters, authorId: viewerId } : filters
  const reviews = getReviews(query, viewerId)
  const resetKey = JSON.stringify([filters.order, filters.business, filters.tags])

  return (
    <>
      <h2 className="section-title">{title}</h2>
      <FilterBar
        filters={filters}
        orderOptions={orderOptions}
        types={getPlaceTypes()}
        allTags={getTags()}
      />
      <ReviewsResults key={resetKey} reviews={reviews} zobrazitAutora={zobrazitAutora} />
    </>
  )
}
