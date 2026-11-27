import { useState } from 'react'
import { Link } from 'react-router-dom'
import GuardedLink from './GuardedLink.jsx'
import '../styles/header.css'

export default function Header({ isAuthenticated, isAdmin, onRequireLogin }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const g = { isAuthenticated, onRequireLogin }

  return (
    <header>
      <div className="nav-first">
        <div>
          <Link to="/" className="logo">Reviewed</Link>
        </div>

        <nav className="nav-explore">
          <Link to="/places?business=2">Restaurace</Link>
          <Link to="/places?business=1">Kavárny</Link>
          <Link to="/places?business=4">Bary</Link>
        </nav>

        <nav className="nav-icons">
          {isAdmin && (
            <div className="admin-dropdown">
              <a href="#"><span className="material-symbols-outlined">admin_panel_settings</span></a>
              <div className="admin-dropdown-content">
                <Link to="/admin/addPlace">Přidat podnik</Link>
                <a href="#">Schvalování fotek</a>
                <a href="#">Správa uživatelů</a>
              </div>
            </div>
          )}

          {!isAuthenticated && (
            <>
              <Link to="/login" className="nav-link">Přihlásit se</Link>
              <Link to="/register" className="nav-link">Registrace</Link>
            </>
          )}

          {isAuthenticated && (
            <Link to="/profile"><span className="material-symbols-outlined">person</span></Link>
          )}

          <button id="menu-toggle" type="button" className="icon-button"
                  aria-label="Menu" aria-expanded={menuOpen}
                  onClick={() => setMenuOpen(!menuOpen)}>
            <span className="material-symbols-outlined">menu</span>
          </button>
        </nav>
      </div>

      <div className={`nav-second${menuOpen ? ' open' : ''}`}>
        <nav className="nav-drop">
          <GuardedLink to="/insert" guarded {...g}>
            <span className="material-symbols-outlined">add</span>
            Přidat recenzi
          </GuardedLink>
          <GuardedLink to="/reviews" {...g}>
            <span className="material-symbols-outlined">reviews</span>
            Recenze
          </GuardedLink>
          <GuardedLink to="/places" {...g}>
            <span className="material-symbols-outlined">restaurant</span>
            Podniky
          </GuardedLink>
          <GuardedLink to="/visits" guarded {...g}>
            <span className="material-symbols-outlined">apps</span>
            Moje recenze
          </GuardedLink>
          <GuardedLink to="/saved" guarded {...g}>
            <span className="material-symbols-outlined">bookmark</span>
            Uložené
          </GuardedLink>
          <GuardedLink to="/friends" guarded {...g}>
            <span className="material-symbols-outlined">group</span>
            Přátelé
          </GuardedLink>
        </nav>
      </div>
    </header>
  )
}