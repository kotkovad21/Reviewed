import { memo } from 'react'
import { Link } from 'react-router-dom'
import StarRating from './StarRating.jsx'
import { fotkaUrl, THUMB_WIDTH } from '../services/photoService.js'

// Karta recenze v seznamu /reviews (původně fragments/visitsLoad.html).
// memo: karta se překreslí jen když se změní recenze.
// eager: karta je hned vidět nahoře na stránce, její fotka se má načítat okamžitě (ne líně)
function ReviewListCard({ recenze: r, zobrazitAutora = false, eager = false }) {
  return (
    <article className="card">
      <Link to={`/review/${r.idObsahu}`}>
        <div className="card-image-placeholder">
          {r.idTitulniFotky !== null ? (
            <img
              src={fotkaUrl(r.idTitulniFotky, THUMB_WIDTH)} alt="Náhled recenze"
              loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
              decoding="async"
            />
          ) : (
            <div className="fallback-box">
              <span className="material-symbols-outlined">image</span>
            </div>
          )}
        </div>

        <div className="card-content">
          <h3>{r.podnik?.nazev}</h3>
          {zobrazitAutora && (
            <div className="author-row">
              <p>Autor:</p>
              <h4>{r.autor}</h4>
            </div>
          )}
          <StarRating value={r.hodnoceni} />
        </div>
      </Link>
    </article>
  )
}

export default memo(ReviewListCard)
