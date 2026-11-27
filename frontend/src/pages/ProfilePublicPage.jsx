import { useReducer } from 'react'
import { useParams } from 'react-router-dom'
import ReviewListCard from '../components/ReviewListCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getReviews } from '../services/dataService.js'
import { getStatus, sendRequest } from '../services/friendsService.js'
import { getUserById } from '../services/userService.js'
import profilePublicCss from '../styles/ProfilePublic.css?inline'

// Veřejný profil jiného uživatele (původně profilePublic.html)
export default function ProfilePublicPage() {
  usePageStyles(profilePublicCss)
  const { id } = useParams()
  const autorId = Number(id)
  const { user } = useAuth()
  const mojeId = user ? user.idUzivatele : null
  const [, refresh] = useReducer((n) => n + 1, 0)

  const autor = getUserById(autorId)
  if (!autor) return <p>Uživatel nenalezen.</p>

  const recenze = getReviews({ order: 'latest', authorId: autorId }, mojeId)
  const stav = mojeId !== null && mojeId !== autorId ? getStatus(mojeId, autorId) : null

  const handleAdd = (e) => {
    e.preventDefault()
    sendRequest(mojeId, autorId)
    refresh()
  }

  return (
    <>
      <section className="section-basic">
        <div className="basic-info">
          <div className="profile-photo">
            <img src="/default_pfp.png" alt="Default profile picture" />
          </div>

          <div className="bio">
            <h4>{autor.popisProfilu}</h4>
          </div>

          <div className="name">
            <h2 className="first-name">{autor.prezdivka}</h2>
          </div>
        </div>
      </section>

      {stav !== null && (
        <div className="friend-actions">
          {(stav === 'NONE' || stav === 'RECEIVED') && (
            <form onSubmit={handleAdd}>
              <button type="submit" className="friends-status">Přidat do přátel</button>
            </form>
          )}
          {stav === 'FRIENDS' && <p className="friends-status">Jste přátelé</p>}
          {stav === 'SENT' && <p className="friends-status">Žádost odeslána</p>}
        </div>
      )}

      <section className="visits">
        <h2 className="label">Recenze</h2>
        {recenze.length === 0 ? (
          <div>
            <p>Tento uživatel zatím nenapsal žádné recenze.</p>
          </div>
        ) : (
          <div className="cards-grid">
            {recenze.map((r) => (
              <ReviewListCard key={r.idObsahu} recenze={r} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
