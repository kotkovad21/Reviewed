import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import StarRating from '../components/StarRating.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getPlace, getReviewsForPlace, toggleSavedPlace } from '../services/dataService.js'
import { fotkaUrl, podnikFotkaUrl, THUMB_WIDTH } from '../services/photoService.js'
import placeCss from '../styles/place.css?inline'

export default function PlaceDetailPage() {
  usePageStyles(placeCss)
  const { id } = useParams()
  const placeId = Number(id)
  const { showAuthModal } = useOutletContext()
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  // po kliknutí na "Uložit" se stav drží tady, jinak se bere ze stránky načtené z backendu
  const [savedOverride, setSavedOverride] = useState({ placeId: null, value: false })

  const { data, loading, error } = useAsync(async () => {
    const podnik = await getPlace(placeId, viewerId)
    if (!podnik) return null
    return { podnik, recenze: await getReviewsForPlace(placeId, viewerId) }
  }, [placeId, viewerId])

  if (loading || error) return <AsyncState loading={loading} error={error} />
  if (!data) return <p>Podnik nenalezen.</p>

  const { podnik, recenze } = data
  const fotkyZRecenzi = recenze.flatMap((r) =>
    r.fotky.map((f) => ({ idFotky: f.idFotky, autor: r.autor }))
  )

  const jeUlozen = savedOverride.placeId === placeId ? savedOverride.value : Boolean(podnik.ulozeno)

  const handleSave = async (e) => {
    e.preventDefault()
    const value = await toggleSavedPlace(viewerId, podnik.idPodniku)
    setSavedOverride({ placeId, value })
  }

  return (
    <section className="place-card">
      <div className="heading">
        <h1 className="name">{podnik.nazev}</h1>
        <p className="category-tag">{podnik.typPodniku.nazev}</p>
        <StarRating value={podnik.prumer} />
        {podnik.popis && <p className="bio">{podnik.popis}</p>}
      </div>

      <div className="contact">
        {podnik.telefon && (
          <div className="phone">
            <span className="material-symbols-outlined">call</span>
            <p>{podnik.telefon}</p>
          </div>
        )}

        {podnik.urlWebu && (
          <div className="link">
            <span className="material-symbols-outlined">link_2</span>
            <a className="url" href={podnik.urlWebu}>{podnik.urlWebu}</a>
          </div>
        )}

        <div className="location">
          <span className="material-symbols-outlined">location_on</span>

          <div className="address">
            <div className="address-line">
              <p>{podnik.adresa.ulice}</p>
              <p>{podnik.adresa.cisloPopisne}</p>,
            </div>

            <div className="address-line">
              <p>{podnik.adresa.mesto.nazev}</p>
              <p>{podnik.adresa.psc}</p>
            </div>
          </div>
        </div>
      </div>

      {user && (
        <form className="save-form" onSubmit={handleSave}>
          <button type="submit" className={`save-button${jeUlozen ? ' active' : ''}`}>
            <span className="material-symbols-outlined">
              {jeUlozen ? 'bookmark_added' : 'bookmark'}
            </span>
            <span>{jeUlozen ? 'Uloženo' : 'Uložit'}</span>
          </button>
        </form>
      )}

      {podnik.oteviraciDoba && (
        <div className="opening">
          <p>Otevírací doba:</p>
          <p>{podnik.oteviraciDoba}</p>
        </div>
      )}

      {podnik.stitky.length > 0 && (
        <section className="tags-section">
          <ul className="tags">
            {podnik.stitky.map((s) => (
              <li className="tag" key={s.nazev}>{s.nazev}</li>
            ))}
          </ul>
        </section>
      )}

      {(podnik.profilovaFotka || fotkyZRecenzi.length > 0) && (
        <section className="photo-section">
          <div className="photos">
            {podnik.profilovaFotka && (
              <div className="photo">
                <img
                  src={podnikFotkaUrl(podnik, THUMB_WIDTH)} alt="Profilová fotka podniku"
                  loading="lazy" decoding="async"
                />
                <div className="author-row">
                  <p>Autor:</p>
                  <h4>Majitel podniku</h4>
                </div>
              </div>
            )}

            {fotkyZRecenzi.map((f) => (
              <div className="photo" key={f.idFotky}>
                <img
                  src={fotkaUrl(f.idFotky, THUMB_WIDTH)} alt="Fotka z recenze"
                  loading="lazy" decoding="async"
                />
                <div className="author-row">
                  <p>Autor:</p>
                  <h4>{f.autor || 'Anonym'}</h4>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="reviews-section">
        {/* h2 (ne h3), aby nadpisy na stránce šly popořadě; vzhled určuje třída label */}
        <h2 className="label">Recenze</h2>

        {recenze.length === 0 && (
          <div className="no-reviews">
            <p>Zatím tu nejsou žádné recenze. Buďte první, kdo tento podnik ohodnotí!</p>
          </div>
        )}

        {user ? (
          <Link
            to={`/insert?podnikId=${podnik.idPodniku}&typId=${podnik.typPodniku.idTypuPodniku}`}
            className="insert-button"
          >
            <span className="material-symbols-outlined">add</span>
            Přidat recenzi
          </Link>
        ) : (
          <a href="#" onClick={showAuthModal} className="insert-button">
            <span className="material-symbols-outlined">add</span>
            Přidat recenzi
          </a>
        )}

        {recenze.length > 0 && (
          <div className="reviews">
            {recenze.map((r) => (
              <article className="card" key={r.idObsahu}>
                <Link to={`/review/${r.idObsahu}`}>
                  <div className="card-image-placeholder">
                    {r.fotky.length > 0 ? (
                      <img
                        src={fotkaUrl(r.fotky[0].idFotky, THUMB_WIDTH)} alt="Náhled recenze"
                        loading="lazy" decoding="async"
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%', height: 200, background: '#eee', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#ccc' }}>
                          image
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="card-content">
                    <div className="author-row">
                      <p>Autor:</p>
                      <h4>{r.autor}</h4>
                    </div>
                    <StarRating value={r.hodnoceni} className="rating-review" />
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  )
}
