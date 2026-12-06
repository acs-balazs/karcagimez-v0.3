import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AUTH_EXPIRED_EVENT, api } from '../services/api.js'
import AuthContext from './AuthContextValue.js'

const TOKEN_STORAGE_KEY = 'karcagi-mez-admin-token'
export const SESSION_EXPIRED_FLAG_KEY = 'karcagi-mez-admin-session-expired'

function getTokenExpirationMs(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const payload = JSON.parse(window.atob(padded))
    return typeof payload?.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function isTokenExpired(token) {
  const expiresAt = getTokenExpirationMs(token)
  return !expiresAt || expiresAt <= Date.now()
}

function readValidStoredToken() {
  const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY)
  if (!stored) return null

  if (isTokenExpired(stored)) {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    window.sessionStorage.setItem(SESSION_EXPIRED_FLAG_KEY, '1')
    return null
  }

  return stored
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readValidStoredToken())
  const [verifiedToken, setVerifiedToken] = useState(null)
  const lastVerifyAtRef = useRef(0)

  const clearSession = useCallback(({ expired = false } = {}) => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    if (expired) {
      window.sessionStorage.setItem(SESSION_EXPIRED_FLAG_KEY, '1')
    }
    setToken(null)
    setVerifiedToken(null)
  }, [])

  const expireSessionNow = useCallback(() => {
    clearSession({ expired: true })
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
  }, [clearSession])

  const checkSessionNow = useCallback(
    async ({ forceVerify = false } = {}) => {
      if (!token) return false

      if (isTokenExpired(token)) {
        expireSessionNow()
        return false
      }

      const now = Date.now()
      if (!forceVerify && now - lastVerifyAtRef.current < 30_000) {
        return true
      }

      lastVerifyAtRef.current = now
      try {
        await api.verifyAdmin(token)
        setVerifiedToken(token)
        return true
      } catch (error) {
        if (error?.name === 'AbortError') return true
        if (error?.status === 401 || error?.status === 403 || isTokenExpired(token)) {
          expireSessionNow()
          return false
        }
        return true
      }
    },
    [token, expireSessionNow],
  )

  const login = useCallback(async (credentials) => {
    const result = await api.login(credentials)
    window.localStorage.setItem(TOKEN_STORAGE_KEY, result.token)
    window.sessionStorage.removeItem(SESSION_EXPIRED_FLAG_KEY)
    lastVerifyAtRef.current = Date.now()
    setToken(result.token)
    setVerifiedToken(result.token)
  }, [])

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_EXPIRED_FLAG_KEY)
    clearSession({ expired: false })
  }, [clearSession])

  useEffect(() => {
    if (!token) return undefined

    let active = true
    const controller = new AbortController()

    const expiresAt = getTokenExpirationMs(token)
    const remainingMs = expiresAt ? expiresAt - Date.now() : 0

    if (remainingMs > 0 && verifiedToken !== token) {
      lastVerifyAtRef.current = Date.now()
      api
        .verifyAdmin(token, controller.signal)
        .then(() => {
          if (active) setVerifiedToken(token)
        })
        .catch((error) => {
          if (error?.name === 'AbortError') return
          if (active) expireSessionNow()
        })
    }

    const expiryTimer = window.setTimeout(() => {
      if (active) expireSessionNow()
    }, Math.max(0, remainingMs))

    const heartbeat = window.setInterval(() => {
      if (isTokenExpired(token)) {
        expireSessionNow()
      }
    }, 15_000)

    const onResume = () => {
      if (document.visibilityState === 'hidden') return
      void checkSessionNow({ forceVerify: true })
    }

    window.addEventListener('focus', onResume)
    document.addEventListener('visibilitychange', onResume)

    return () => {
      active = false
      controller.abort()
      if (expiryTimer) window.clearTimeout(expiryTimer)
      window.clearInterval(heartbeat)
      window.removeEventListener('focus', onResume)
      document.removeEventListener('visibilitychange', onResume)
    }
  }, [token, verifiedToken, expireSessionNow, checkSessionNow])

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== TOKEN_STORAGE_KEY) return
      const nextToken = readValidStoredToken()
      setToken(nextToken)
      if (!nextToken) setVerifiedToken(null)
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const isAuthenticated = Boolean(token) && verifiedToken === token
  const verifying = Boolean(token) && verifiedToken !== token

  const value = useMemo(
    () => ({
      token: isAuthenticated ? token : null,
      rawToken: token,
      isAuthenticated,
      verifying,
      checkSessionNow,
      login,
      logout,
    }),
    [token, isAuthenticated, verifying, checkSessionNow, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
