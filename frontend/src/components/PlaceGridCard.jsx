import { Link } from 'react-router-dom'
import { fotkaUrl, podnikFotkaUrl } from '../services/photoService.js'

// Karta podniku v seznamu /places (původně fragments/placesLoad.html).
// Náhled: nejdřív profilová fotka podniku, jinak první fotka z recenzí, jinak ikona.
export default function PlaceGridCard({ podnik: p }) {
  return (
    <article>
      <Link className="card" to={`/place/${p.idPodniku}`}>
        <div className="card-image-placeholder">
          {p.profilovaFotka ? (
            <img src={podnikFotkaUrl(p)} loading="lazy" alt="Náhled" />
          ) : p.idTitulniFotky ? (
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
