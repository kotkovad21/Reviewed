import { Link } from 'react-router-dom'
import GuardedLink from './GuardedLink.jsx'
import '../styles/footer.css'

export default function Footer({ isAuthenticated, onRequireLogin }) {
  const g = { isAuthenticated, onRequireLogin }

  return (
    <footer>
      <div className="footer-content">
        <div className="logo-container">
          <Link to="/" className="logo">Reviewed</Link>
        </div>

        <div className="footer-col">
          <h4>Navigace</h4>
          <ul>
            <li><GuardedLink to="/insert" guarded {...g}>Přidat recenzi</GuardedLink></li>
            <li><GuardedLink to="/reviews" {...g}>Recenze</GuardedLink></li>
            <li><GuardedLink to="/places" {...g}>Podniky</GuardedLink></li>
            <li><GuardedLink to="/visits" guarded {...g}>Moje Recenze</GuardedLink></li>
            <li><GuardedLink to="/saved" guarded {...g}>Uložené</GuardedLink></li>
            <li><GuardedLink to="/friends" guarded {...g}>Přátelé</GuardedLink></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Legal</h4>
          <ul>
            <li><a href="#">Privacy Policy</a></li>
            <li><a href="#">Terms of Use</a></li>
            <li><a href="#">Cookies</a></li>
            <li><a href="#">Kontaktujte nás</a></li>
          </ul>
        </div>
        <div>
          <img src="/footer_img.webp" alt="food illustration" loading="lazy" decoding="async" />
        </div>
      </div>

      <div className="footer-bottom">
        <p>Daniela Kotková 1.WT 2026</p>
      </div>
    </footer>
  )
}