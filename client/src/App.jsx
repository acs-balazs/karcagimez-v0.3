import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ScrollToTop from './components/common/ScrollToTop.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import SiteLayout from './components/layout/SiteLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import ShopPage from './pages/ShopPage.jsx'

const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'))
const StoryPage = lazy(() => import('./pages/StoryPage.jsx'))
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage.jsx'))

const AdminLayout = lazy(() => import('./features/admin/components/AdminLayout.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const ProductManagePage = lazy(() => import('./features/admin/ProductManagePage.jsx'))
const StoryManagePage = lazy(() => import('./features/admin/StoryManagePage.jsx'))

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<div className="grid min-h-svh place-items-center bg-bg text-system-grey-600">Betöltés…</div>}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route element={<HomePage />} path="/" />
            <Route element={<ShopPage />} path="/termekek" />
            <Route element={<ProductDetailPage />} path="/termek/:slug" />
            <Route element={<StoryPage />} path="/tortenet" />
            <Route element={<ContactPage />} path="/kapcsolat" />
            <Route element={<PrivacyPolicyPage />} path="/adatvedelmi-tajekoztato" />
          </Route>
          <Route element={<AdminPage />} path="/admin/login" />
          <Route element={<AdminLayout />} path="/admin">
            <Route element={<Navigate replace to="/admin/products" />} index />
            <Route element={<ProductManagePage />} path="products" />
            <Route element={<StoryManagePage />} path="story" />
          </Route>
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
