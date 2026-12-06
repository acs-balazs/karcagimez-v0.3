import SeoHead from "../../../components/common/SeoHead.jsx";
import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { ToastProvider } from '@/components/coss/toast'
import { TooltipProvider } from '@/components/coss/tooltip'
import { useAuth } from '../../../context/useAuth.js'
import { AUTH_EXPIRED_EVENT } from '../../../services/api.js'
import { notify } from '../lib/notify.js'
import '../admin.css'
import AdminSidebar from './AdminSidebar.jsx'
const CommandPalette = lazy(() => import('./CommandPalette.jsx'))
import { ConfirmProvider } from './ConfirmProvider.jsx'

function AdminLayout() {
  const { isAuthenticated, verifying, checkSessionNow, logout } = useAuth()
  const [paletteRequested, setPaletteRequested] = useState(false)

  useEffect(() => {
    if (paletteRequested) return undefined
    const onFirstShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteRequested(true)
      }
    }
    window.addEventListener('keydown', onFirstShortcut)
    return () => window.removeEventListener('keydown', onFirstShortcut)
  }, [paletteRequested])
  const location = useLocation()

  useEffect(() => {
    void checkSessionNow()
  }, [location.pathname, checkSessionNow])

  useEffect(() => {
    document.body.classList.add('admin-root')
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => {
      document.body.classList.remove('admin-root')
      meta.remove()
    }
  }, [])

  useEffect(() => {
    const onExpired = () => {
      logout()
      notify.error('A munkamenet lejárt', 'Jelentkezz be újra a folytatáshoz.')
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [logout])

  if (verifying) {
    return (
      <div className="admin-theme grid min-h-screen place-items-center text-sm">
        <span className="admin-muted">Jogosultság ellenőrzése…</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location.pathname }} to="/admin/login" />
  }

  return (
    <ToastProvider>
      <SeoHead noindex path="/admin" title="Adminisztráció — Karcagi Méz" />
    <TooltipProvider>
        <ConfirmProvider>
          <div className="admin-theme">
            <header className="admin-header sticky top-0 z-30 border-b">
              <div className="admin-header-content mx-auto flex min-h-[68px] items-center justify-between gap-5 max-[680px]:min-h-[60px]">
                <Link className="flex items-center gap-3 text-inherit no-underline" to="/admin/products">
                  <span className="admin-brand-mark grid size-9 shrink-0 place-items-center rounded-lg font-serif text-lg font-bold">K</span>
                  <span>
                    <strong className="block text-sm font-semibold">Karcagi Méz</strong>
                    <small className="admin-muted block text-xs">Adminisztráció</small>
                  </span>
                </Link>
                <Link className="admin-accent-link admin-header-shop-link text-sm font-medium underline-offset-4 hover:underline max-[480px]:text-xs" to="/">
                  Webáruház <span className="max-[380px]:hidden">megnyitása </span><span aria-hidden="true">↗</span>
                </Link>
              </div>
            </header>
            <div className="admin-content-width mx-auto grid grid-cols-[220px_minmax(0,1fr)] gap-7 py-8 max-[820px]:grid-cols-1 max-[820px]:gap-4 max-[600px]:py-4">
              <AdminSidebar onLogout={logout} />
              <main className="min-w-0"><Outlet /></main>
            </div>
            {paletteRequested && <Suspense fallback={null}><CommandPalette initialOpen /></Suspense>}
          </div>
        </ConfirmProvider>
      </TooltipProvider>
    </ToastProvider>
  )
}

export default AdminLayout
