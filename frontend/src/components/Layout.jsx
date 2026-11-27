import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from './Header.jsx'
import SimpleHeader from './SimpleHeader.jsx'
import Footer from './Footer.jsx'
import AuthModal from './AuthModal.jsx'
import DemoBanner from './DemoBanner.jsx'
import { useAuth } from '../context/useAuth.js'

export default function Layout({ simpleHeader = false }) {
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const { user } = useAuth()
  const isAuthenticated = user !== null
  const isAdmin = user !== null && (user.idRole === 2 || user.idRole === 3)

  const showAuthModal = (e) => {
    if (e) e.preventDefault()
    setAuthModalOpen(true)
  }

  return (
    <>
      <DemoBanner />
      {simpleHeader ? (
        <SimpleHeader />
      ) : (
        <Header isAuthenticated={isAuthenticated} isAdmin={isAdmin} onRequireLogin={showAuthModal} />
      )}
      <main>
        <Outlet context={{ showAuthModal }} />
      </main>
      <Footer isAuthenticated={isAuthenticated} onRequireLogin={showAuthModal} />
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </>
  )
}
