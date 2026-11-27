import { Link } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import PlaceGridCard from '../components/PlaceGridCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getSavedPlaces } from '../services/dataService.js'
import savedCss from '../styles/saved.css?inline'

export default function SavedPage() {
  usePageStyles(savedCss)
  const { user } = useAuth()
  const { data: ulozenePodniky, loading, error } = useAsync(
    () => getSavedPlaces(user.idUzivatele),
    [user.idUzivatele]
  )

  return (
    <div className="saved-container">
      <section className="saved-section">
        <h2 className="section-title">Moje uložené podniky</h2>

        <AsyncState loading={loading} error={error}>
          {ulozenePodniky && ulozenePodniky.length === 0 ? (
            <div className="empty-state">
              <span className="material-symbols-outlined">bookmark_border</span>
              <p>Zatím nemáte uložené žádné podniky.</p>
              <Link to="/places" className="btn-explore">Prozkoumat podniky</Link>
            </div>
          ) : (
            <div className="cards-grid">
              {ulozenePodniky?.map((p) => (
                <PlaceGridCard key={p.idPodniku} podnik={p} />
              ))}
            </div>
          )}
        </AsyncState>
      </section>
    </div>
  )
}
