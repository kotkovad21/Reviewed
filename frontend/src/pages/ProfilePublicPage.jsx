import { useParams } from 'react-router-dom'
import AsyncState from '../components/AsyncState.jsx'
import PublicProfileView from '../components/PublicProfileView.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import {
  getFriendStatus, getReviewsByAuthor, getUserProfile, sendFriendRequest,
} from '../services/dataService.js'
import { userPhotoUrl } from '../services/photoService.js'
import profilePublicCss from '../styles/ProfilePublic.css?inline'

// Veřejný profil jiného uživatele (původně profilePublic.html)
export default function ProfilePublicPage() {
  usePageStyles(profilePublicCss)
  const { id } = useParams()
  const autorId = Number(id)
  const { user } = useAuth()
  const mojeId = user ? user.idUzivatele : null
  const jeCizi = mojeId !== null && mojeId !== autorId

  const profile = useAsync(() => getUserProfile(autorId), [autorId])
  const reviews = useAsync(() => getReviewsByAuthor(autorId, mojeId), [autorId, mojeId])
  const friend = useAsync(
    () => (jeCizi ? getFriendStatus(mojeId, autorId) : Promise.resolve(null)),
    [autorId, mojeId]
  )

  if (profile.loading || profile.error) {
    return <AsyncState loading={profile.loading} error={profile.error} />
  }
  const autor = profile.data
  if (!autor) return <p>Uživatel nenalezen.</p>

  const stav = jeCizi ? friend.data : null

  const handleAdd = async (e) => {
    e.preventDefault()
    await sendFriendRequest(mojeId, autorId)
    friend.reload()
  }

  return (
    <PublicProfileView profile={autor} photoUrl={userPhotoUrl(autor)} reviews={reviews}>
      {stav && (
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
    </PublicProfileView>
  )
}
