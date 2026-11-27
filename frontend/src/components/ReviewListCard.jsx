import { Link } from 'react-router-dom'
import StarRating from './StarRating.jsx'
import { fotkaUrl } from '../services/photoService.js'

// Karta recenze v seznamu /reviews (původně fragments/visitsLoad.html)
export default function ReviewListCard({ recenze: r, zobrazitAutora = false }) {
  return (
    <article className="card">
      <Link to={`/review/${r.idObsahu}`}>
        <div className="card-image-placeholder">
          {r.idTitulniFotky !== null ? (
            <img src={fotkaUrl(r.idTitulniFotky)} alt="Náhled recenze" loading="lazy" />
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
