import { Link } from 'react-router-dom'
import '../styles/header.css'

// Zjednodušená hlavička pro přihlášení a registraci (jen logo)
export default function SimpleHeader() {
  return (
    <header>
      <div className="nav-first">
        <div>
          <Link to="/" className="logo">Reviewed</Link>
        </div>
      </div>
    </header>
  )
}
