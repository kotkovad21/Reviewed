import { memo } from 'react'
import { Link } from 'react-router-dom'
import { fotkaUrl, podnikFotkaUrl, THUMB_WIDTH } from '../services/photoService.js'

// Karta podniku v sekci "Doporučujeme" na úvodní stránce.
// memo: karta se překreslí jen když se změní podnik, ne při každém překreslení stránky.
function PlaceCard({ podnik: p }) {
  return (
    <article>
      <Link className="popularcard" to={`/place/${p.idPodniku}`}>
        <div className="card-image-placeholder">
          {p.profilovaFotka ? (
            <img
              src={podnikFotkaUrl(p, THUMB_WIDTH)} alt="Titulní fotka" loading="lazy" decoding="async"
            />
          ) : p.idTitulniFotky ? (
            <img
              src={fotkaUrl(p.idTitulniFotky, THUMB_WIDTH)} alt="Titulní fotka z recenze"
              loading="lazy" decoding="async"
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

export default memo(PlaceCard)
