import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import { getUserById } from '../services/userService.js'
import profileCss from '../styles/profile.css?inline'
import { formatDate } from '../utils/formatDate.js'

// Můj profil (původně profile.html)
export default function ProfilePage() {
  usePageStyles(profileCss)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const uzivatel = getUserById(user.idUzivatele)

  const handleLogout = (e) => {
    e.preventDefault()
    logout()
    navigate('/')
  }

  return (
    <>
      <section className="section-basic">
        <div className="basic-info">
          <div className="profile-photo">
            <img src="/default_pfp.png" alt="Default profile picture" />
          </div>

          <div className="bio">
            <h4>{uzivatel?.popisProfilu}</h4>
          </div>

          <div className="name">
            <h2 className="first-name">{uzivatel?.prezdivka}</h2>
          </div>
        </div>
      </section>
      <div className="content">
        <section className="private-info">
          <div className="info-grid">
            <p className="label">Email:</p>
            <p className="data">{uzivatel?.email}</p>
            <p className="label">Křestní jméno:</p>
            <p className="data">{uzivatel?.krestniJmeno}</p>
            <p className="label">Příjmení:</p>
            <p className="data">{uzivatel?.prijmeni}</p>
            <p className="label">Město:</p>
            <p className="data">{uzivatel?.mesto?.nazev}</p>
            <p className="label">Datum Registrace:</p>
            <p className="data">{formatDate(uzivatel?.datumRegistrace)}</p>
          </div>
        </section>

        <section className="profile-settings">
          <h3>Nastavení profilu</h3>
          <div className="profile-settings-grid">
            <button className="setting" type="button">Přezdívka</button>
            <button className="setting" type="button">Profilová fotka</button>
            <button className="setting" type="button">Popis Profilu</button>
            <button className="setting" type="button">Jméno a Příjmení</button>
          </div>
        </section>
      </div>
      <section className="account-settings">
        <h3>Nastavení účtu</h3>
        <div className="account-settings-grid">
          <button className="setting" type="button">Heslo</button>
          <button className="setting" type="button">Email</button>
          <button className="setting" type="button">Jazyk</button>
          <button className="setting" type="button">Lokace</button>
          <button className="setting" type="button">Měna</button>
          <form onSubmit={handleLogout} className="logout-form">
            <button type="submit" className="setting">Odhlásit se</button>
          </form>
        </div>
      </section>
    </>
  )
}
