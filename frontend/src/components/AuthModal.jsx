import { Link } from 'react-router-dom'
import '../styles/AuthModal.css'

export default function AuthModal({ open, onClose }) {
  if (!open) return null

  return (
    <div id="authModal" className="auth-modal-overlay" style={{ display: 'flex' }}
         onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="auth-modal-box">
        <h2>Je potřeba se přihlásit</h2>
        <p>Pro přístup k této funkci si prosím vytvořte účet, nebo se přihlaste.</p>
        <div className="auth-modal-buttons">
          <Link to="/login" className="login-button" onClick={onClose}>Přihlásit se</Link>
          <Link to="/register" className="register-button" onClick={onClose}>Registrovat</Link>
          <button onClick={onClose} className="back-button">Zpět</button>
        </div>
      </div>
    </div>
  )
}