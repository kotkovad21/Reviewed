import { Link } from 'react-router-dom'
import { fotkaUrl, podnikFotkaUrl } from '../services/photoService.js'

export default function PlaceCard({ podnik: p }) {
  return (
    <article>
      <Link className="popularcard" to={`/place/${p.idPodniku}`}>
        <div className="card-image-placeholder">
          {p.profilovaFotka ? (
            <img src={podnikFotkaUrl(p)} alt="Titulní fotka" loading="lazy" />
          ) : p.idTitulniFotky ? (
            <img src={fotkaUrl(p.idTitulniFotky)} alt="Titulní fotka z recenze" loading="lazy" />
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