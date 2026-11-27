import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BioDialog, CityDialog, EmailDialog, NameDialog, NicknameDialog, PasswordDialog, PhotoDialog,
} from '../components/ProfileDialogs.jsx'
import PublicProfileView from '../components/PublicProfileView.jsx'
import { useAuth } from '../context/useAuth.js'
import { useAsync } from '../hooks/useAsync.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getReviewsByAuthor } from '../services/dataService.js'
import { userPhotoUrl } from '../services/photoService.js'
import profileCss from '../styles/profile.css?inline'
import profilePublicCss from '../styles/ProfilePublic.css?inline'
import '../styles/profileEdit.css'
import { formatDate } from '../utils/formatDate.js'

// Můj profil (původně profile.html). Výchozí je veřejný profil tak, jak ho vidí ostatní uživatelé,
// tlačítkem se přepne na nastavení profilu a účtu (a zpět).
export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [view, setView] = useState('public') // 'public' | 'settings'
  const [dialog, setDialog] = useState(null) // která úprava je otevřená
  const [saved, setSaved] = useState(false) // krátké potvrzení po uložení
  const [photoVersion, setPhotoVersion] = useState(() => Date.now())

  // každý pohled má svoje CSS (třídy jako .section-basic se v obou liší)
  usePageStyles(view === 'public' ? profilePublicCss : profileCss)

  // Recenze tak, jak je vidí ostatní (bez soukromých a anonymních)
  const reviews = useAsync(
    () => getReviewsByAuthor(user.idUzivatele, user.idUzivatele, { asPublic: true }),
    [user.idUzivatele]
  )

  useEffect(() => {
    if (!saved) return undefined
    const timer = setTimeout(() => setSaved(false), 2500)
    return () => clearTimeout(timer)
  }, [saved])

  const closeDialog = () => setDialog(null)
  const handleSaved = () => {
    setPhotoVersion(Date.now()) // po změně fotky se musí načíst nová
    setDialog(null)
    setSaved(true)
  }

  const handleLogout = async (e) => {
    e.preventDefault()
    await logout()
    navigate('/')
  }

  const dialogProps = { user, photoVersion, onClose: closeDialog, onSaved: handleSaved }
  const photoUrl = userPhotoUrl(user, photoVersion)

  return (
    <>
      {view === 'public' ? (
        <PublicProfileView profile={user} photoUrl={photoUrl} reviews={reviews}>
          <div className="friend-actions">
            <button type="button" className="friends-status" onClick={() => setView('settings')}>
              Nastavení profilu
            </button>
          </div>
        </PublicProfileView>
      ) : (
        <>
          <button type="button" className="profile-view-switch" onClick={() => setView('public')}>
            Zobrazit veřejný profil
          </button>

          <section className="section-basic">
            <div className="basic-info">
              <div className="profile-photo">
                <img src={photoUrl} alt="Profilová fotka" />
              </div>

              <div className="bio">
                <h4>{user.popisProfilu}</h4>
              </div>

              <div className="name">
                <h2 className="first-name">{user.prezdivka}</h2>
              </div>
            </div>
          </section>
          <div className="content">
            <section className="private-info">
              <div className="info-grid">
                <p className="label">Email:</p>
                <p className="data">{user.email}</p>
                <p className="label">Křestní jméno:</p>
                <p className="data">{user.krestniJmeno}</p>
                <p className="label">Příjmení:</p>
                <p className="data">{user.prijmeni}</p>
                <p className="label">Město:</p>
                <p className="data">{user.mesto?.nazev}</p>
                <p className="label">Datum Registrace:</p>
                <p className="data">{formatDate(user.datumRegistrace)}</p>
              </div>
            </section>

            <section className="profile-settings">
              <h3>Nastavení profilu</h3>
              <div className="profile-settings-grid">
                <button className="setting" type="button" onClick={() => setDialog('nickname')}>Přezdívka</button>
                <button className="setting" type="button" onClick={() => setDialog('photo')}>Profilová fotka</button>
                <button className="setting" type="button" onClick={() => setDialog('bio')}>Popis Profilu</button>
                <button className="setting" type="button" onClick={() => setDialog('name')}>Jméno a Příjmení</button>
              </div>
            </section>
          </div>
          <section className="account-settings">
            <h3>Nastavení účtu</h3>
            <div className="account-settings-grid">
              <button className="setting" type="button" onClick={() => setDialog('password')}>Heslo</button>
              <button className="setting" type="button" onClick={() => setDialog('email')}>Email</button>
              {/* Jazyk a Měna zatím nejsou implementované (stejně jako ve Thymeleaf šabloně) */}
              <button className="setting" type="button">Jazyk</button>
              <button className="setting" type="button" onClick={() => setDialog('city')}>Lokace</button>
              <button className="setting" type="button">Měna</button>
              <form onSubmit={handleLogout} className="logout-form">
                <button type="submit" className="setting">Odhlásit se</button>
              </form>
            </div>
          </section>
        </>
      )}

      {dialog === 'nickname' && <NicknameDialog {...dialogProps} />}
      {dialog === 'photo' && <PhotoDialog {...dialogProps} />}
      {dialog === 'bio' && <BioDialog {...dialogProps} />}
      {dialog === 'name' && <NameDialog {...dialogProps} />}
      {dialog === 'password' && <PasswordDialog {...dialogProps} />}
      {dialog === 'email' && <EmailDialog {...dialogProps} />}
      {dialog === 'city' && <CityDialog {...dialogProps} />}

      {saved && <div className="profile-saved-note" role="status">Změna byla uložena.</div>}
    </>
  )
}
