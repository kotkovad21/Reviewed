import { Link, useNavigate, useParams } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import ReviewOwnerMenu from '../components/ReviewOwnerMenu.jsx'
import StarRating from '../components/StarRating.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { deleteReview, getReview, updateReviewVisibility } from '../services/dataService.js'
import { DETAIL_WIDTH, fotkaUrl } from '../services/photoService.js'
import reviewCss from '../styles/review.css?inline'
import { formatDate } from '../utils/formatDate.js'

export default function ReviewDetailPage() {
  usePageStyles(reviewCss)
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const viewerId = user ? user.idUzivatele : null
  const { data: recenze, loading, error, reload } = useAsync(
    () => getReview(Number(id), viewerId),
    [id, viewerId]
  )

  if (loading || error) return <AsyncState loading={loading} error={error} />
  if (!recenze) return <p>Recenze nenalezena.</p>

  const jeMoje = viewerId !== null && viewerId === recenze.idAutora

  const handleDelete = async () => {
    if (window.confirm('Opravdu chcete tuto recenzi smazat?')) {
      await deleteReview(recenze.idObsahu)
      navigate('/reviews')
    }
  }

  const handleVisibility = async (idViditelnosti) => {
    await updateReviewVisibility(recenze.idObsahu, idViditelnosti)
    reload()
    alert('Viditelnost uložena!')
  }

  return (
    <article className="review-card">
      <div className="top-row">
        <div className="icons">
          {jeMoje && (
            <ReviewOwnerMenu
              idViditelnosti={recenze.idViditelnosti}
              onDelete={handleDelete}
              onVisibilityChange={handleVisibility}
            />
          )}

          <div className="visibility">
            <span className="material-symbols-outlined">{recenze.viditelnost.ikona}</span>
            <p>{recenze.viditelnost.nazev}</p>
          </div>
        </div>

        <div className="heading-column">
          <h1 className="name">
            <Link to={`/place/${recenze.podnik.idPodniku}`}>{recenze.podnik.nazev}</Link>
          </h1>

          <div className="meta-row">
            <span className="label">Typ:</span>
            <span className="value">{recenze.podnik.typPodniku.nazev}</span>
          </div>
        </div>

        <div className="dates">
          <div className="meta-row">
            <span className="label">Nahráno:</span>
            <span className="value">{formatDate(recenze.datumVytvoreni)}</span>
          </div>
          <div className="meta-row">
            <span className="label">Navštíveno:</span>
            <span className="value">{formatDate(recenze.datumNavstevy)}</span>
          </div>
        </div>
      </div>

      <div className="second-row">
        <StarRating value={recenze.hodnoceni} />

        <div className="author-row">
          <span className="label">Autor:</span>

          {recenze.autor !== 'Anonym' ? (
            <Link to={`/profil/${recenze.idAutora}`} className="author">
              <span>{recenze.autor}</span>
            </Link>
          ) : (
            <span className="author">
              <span className="author">{recenze.autor}</span>
            </span>
          )}
        </div>
      </div>

      <div className="main-content">
        <div className="text-column">
          <q className="text">{recenze.text}</q>

          <div className="tags-section">
            <span className="label">#:</span>
            <ul className="tags">
              {recenze.stitky.map((s) => (
                <li className="tag" key={s.nazev}>{s.nazev}</li>
              ))}
            </ul>
          </div>

          <div className="price-row">
            <span className="label">Útrata:</span>
            <div className="spend">
              <span>{recenze.utrata}</span>
              <span>Kč</span>
            </div>
          </div>
        </div>

        {recenze.fotky.length > 0 && (
          <div className="photo-column">
            <div className="images">
              {recenze.fotky.map((f) => (
                <img
                  key={f.idFotky}
                  className="image-small"
                  src={fotkaUrl(f.idFotky, DETAIL_WIDTH)}
                  alt="Fotka z recenze"
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
