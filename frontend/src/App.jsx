import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import InsertPage from './pages/InsertPage.jsx'
import AddPlacePage from './pages/AddPlacePage.jsx'
import HomePage from './pages/HomePage.jsx'
import PlacesPage from './pages/PlacesPage.jsx'
import PlaceDetailPage from './pages/PlaceDetailPage.jsx'
import ReviewsPage from './pages/ReviewsPage.jsx'
import ReviewDetailPage from './pages/ReviewDetailPage.jsx'
import ProfilePublicPage from './pages/ProfilePublicPage.jsx'
import VisitsPage from './pages/VisitsPage.jsx'
import SavedPage from './pages/SavedPage.jsx'
import FriendsPage from './pages/FriendsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/places" element={<PlacesPage />} />
        <Route path="/place/:id" element={<PlaceDetailPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/review/:id" element={<ReviewDetailPage />} />
        <Route path="/profil/:id" element={<ProfilePublicPage />} />

        {/* jen pro přihlášené, jinak přesměrování na /login */}
        <Route element={<RequireAuth />}>
          <Route path="/visits" element={<VisitsPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/insert" element={<InsertPage />} />
        </Route>

        {/* jen pro adminy, ostatní skončí na úvodní stránce */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin/addPlace" element={<AddPlacePage />} />
        </Route>
      </Route>

      {/* přihlášení a registrace mají zjednodušenou hlavičku (jen logo) */}
      <Route element={<Layout simpleHeader />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
    </Routes>
  )
}
