import { memo } from 'react'
import { Link } from 'react-router-dom'
import { fotkaUrl, podnikFotkaUrl, THUMB_WIDTH } from '../services/photoService.js'

// Karta podniku v seznamu /places (původně fragments/placesLoad.html).
// Náhled: nejdřív profilová fotka podniku, jinak první fotka z recenzí, jinak ikona.
// memo: karta se překreslí jen když se změní podnik (při "Načíst další" se nepřekreslují ty původní).
// eager: karta je hned vidět nahoře na stránce, její fotka se má načítat okamžitě (ne líně)
function PlaceGridCard({ podnik: p, eager = false }) {
  const loading = eager ? 'eager' : 'lazy'
  const fetchPriority = eager ? 'high' : undefined

  return (
    <article>
      <Link className="card" to={`/place/${p.idPodniku}`}>
        <div className="card-image-placeholder">
          {p.profilovaFotka ? (
            <img
              src={podnikFotkaUrl(p, THUMB_WIDTH)} loading={loading} fetchPriority={fetchPriority}
              decoding="async" alt="Náhled"
            />
          ) : p.idTitulniFotky ? (
            <img
              src={fotkaUrl(p.idTitulniFotky, THUMB_WIDTH)} loading={loading}
              fetchPriority={fetchPriority} decoding="async" alt="Náhled"
            />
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

export default memo(PlaceGridCard)
