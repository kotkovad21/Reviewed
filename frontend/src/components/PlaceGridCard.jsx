import { Link } from 'react-router-dom'
import { fotkaUrl } from '../services/photoService.js'

// Karta podniku v seznamu /places (původně fragments/placesLoad.html)
export default function PlaceGridCard({ podnik: p }) {
  return (
    <article>
      <Link className="card" to={`/place/${p.idPodniku}`}>
        <div className="card-image-placeholder">
          {p.idTitulniFotky !== null ? (
            <img src={fotkaUrl(p.idTitulniFotky)} loading="lazy" alt="Náhled" />
          ) : (
            <div className="fallback-icon">
              <span className="material-symbols-outlined">image</span>
            </div>
          )}
        </div>
        <h3>{p.nazev}</h3>
        <p>{p.popis}</p>
      </Link>
    </article>
  )
}
