import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { SESSION_EXPIRED_FLAG_KEY } from '../context/AuthContext.jsx'
import { useAuth } from '../context/useAuth.js'

function AdminLogin() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(() => {
    const expired = window.sessionStorage.getItem(SESSION_EXPIRED_FLAG_KEY) === '1'
    if (expired) {
      window.sessionStorage.removeItem(SESSION_EXPIRED_FLAG_KEY)
      return 'A munkamenet lejárt. Jelentkezz be újra a folytatáshoz.'
    }
    return ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await login({ username, password })
    } catch (loginError) {
      setError(loginError.message || 'A bejelentkezés nem sikerült.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-theme grid min-h-screen place-items-center px-5 py-10">
      <section className="admin-login-card w-full max-w-[420px] rounded-xl p-8 max-[480px]:p-6">
        <LinkBrand />
        <h1 className="admin-heading mb-2 mt-8 font-serif text-[32px] font-semibold">Belépés az adminba</h1>
        <p className="admin-muted m-0 text-sm leading-6">Jelentkezz be a webáruház tartalmának kezeléséhez.</p>
        <form className="mt-7 grid gap-4" onSubmit={handleSubmit}>
          <label className="admin-muted grid gap-1.5 text-sm font-medium" htmlFor="username">Felhasználónév
            <input autoComplete="username" className="admin-field min-h-11 rounded-md px-3 text-sm outline-none" id="username" name="username" onChange={(event) => setUsername(event.target.value)} required value={username} />
          </label>
          <label className="admin-muted grid gap-1.5 text-sm font-medium" htmlFor="password">Jelszó
            <input autoComplete="current-password" className="admin-field min-h-11 rounded-md px-3 text-sm outline-none" id="password" name="password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          </label>
          {error && <p className="admin-error m-0 rounded-md px-3 py-2.5 text-sm" role="alert">{error}</p>}
          <button className="admin-button-primary min-h-11 rounded-md px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-55" disabled={submitting} type="submit">{submitting ? 'Belépés…' : 'Belépés'}</button>
        </form>
      </section>
    </main>
  )
}

function LinkBrand() {
  return (
    <Link className="inline-flex items-center gap-3 text-inherit no-underline" to="/">
      <span className="admin-brand-mark grid size-10 place-items-center rounded-lg font-serif text-lg font-bold">K</span>
      <span><strong className="block text-sm">Karcagi Méz</strong><small className="admin-muted text-xs">Adminisztráció</small></span>
    </Link>
  )
}

function AdminPage() {
  const { isAuthenticated, verifying } = useAuth()
  const location = useLocation()

  if (verifying) {
    return (
      <div className="admin-theme grid min-h-screen place-items-center text-sm">
        <span className="admin-muted">Jogosultság ellenőrzése…</span>
      </div>
    )
  }

  if (isAuthenticated) {
    const target =
      typeof location.state?.from === 'string' && location.state.from.startsWith('/admin')
        ? location.state.from
        : '/admin/products'
    return <Navigate replace to={target} />
  }

  return <AdminLogin />
}

export default AdminPage
