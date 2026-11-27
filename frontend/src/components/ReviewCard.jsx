import { memo } from 'react'
import { Link } from 'react-router-dom'
import { fotkaUrl, THUMB_WIDTH } from '../services/photoService.js'

// Karta recenze v posuvníku na úvodní stránce. memo: překreslí se jen při změně recenze.
// eager: karta je hned vidět nahoře na stránce, její fotka se má načítat okamžitě (ne líně)
function ReviewCard({ recenze: r, eager = false }) {
  const maFotku = r.fotky && r.fotky.length > 0

  return (
    <article className="card">
      <Link to={`/review/${r.idObsahu}`}>
        <div className="card-image-placeholder">
          {maFotku ? (
            <img src={fotkaUrl(r.fotky[0].idFotky, THUMB_WIDTH)} alt="Náhled recenze"
                 style={{ width: '100%', height: 200, objectFit: 'cover' }}
                 loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
                 decoding="async" />
          ) : (
            <div style={{ width: '100%', height: 200, background: '#eee', display: 'flex',
                          alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#ccc' }}>image</span>
            </div>
          )}
        </div>
        <div className="card-content">
          <h3>{r.podnik?.nazev}</h3>
          <div className="author-row">
            <p>Autor:</p>
            <h4>{r.autor}</h4>
          </div>
          <div className="rating">
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i}
                    className={`material-symbols-outlined${i <= r.hodnoceni ? ' filled' : ''}`}>
                star
              </span>
            ))}
          </div>
        </div>
      </Link>
    </article>
  )
}

export default memo(ReviewCard)
