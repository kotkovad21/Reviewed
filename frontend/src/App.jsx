import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import AsyncState from './components/AsyncState.jsx'
import Layout from './components/Layout.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import HomePage from './pages/HomePage.jsx'

// Ostatní stránky se stahují až při prvním otevření (rozdělení kódu), takže úvodní stránka je menší a rychlejší.
const PlacesPage = lazy(() => import('./pages/PlacesPage.jsx'))
const PlaceDetailPage = lazy(() => import('./pages/PlaceDetailPage.jsx'))
const ReviewsPage = lazy(() => import('./pages/ReviewsPage.jsx'))
const ReviewDetailPage = lazy(() => import('./pages/ReviewDetailPage.jsx'))
const ProfilePublicPage = lazy(() => import('./pages/ProfilePublicPage.jsx'))
const VisitsPage = lazy(() => import('./pages/VisitsPage.jsx'))
const SavedPage = lazy(() => import('./pages/SavedPage.jsx'))
const FriendsPage = lazy(() => import('./pages/FriendsPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const InsertPage = lazy(() => import('./pages/InsertPage.jsx'))
const AddPlacePage = lazy(() => import('./pages/AddPlacePage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'))

export default function App() {
  return (
    <Suspense fallback={<AsyncState loading />}>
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
    </Suspense>
  )
}
