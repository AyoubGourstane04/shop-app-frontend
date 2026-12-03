import { createContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AuthContextValue } from '../types/auth'
import type { UserProfile } from '../types/user'
import { ApiError, getStoredToken, setStoredToken, TOKEN_KEY } from '../api/client'
import { authApi } from '../api/auth'
import { readExpiry } from '../utils/tokenExpiry'

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(getStoredToken)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [passwordChanged, setPasswordChanged] = useState(false)
  const [status, setStatus] = useState<AuthContextValue['status']>(() => token ? 'loading' : 'ready')
  const [revision, setRevision] = useState(0)
  const authOperation = useRef(0)

  function endSession() {
    authOperation.current++
    setStoredToken(null)
    setToken(null)
    setUser(null)
    setPasswordChanged(false)
    setStatus('ready')
  }

  useEffect(() => {
    if (!token) return

    function checkExpiry() {
      if (getStoredToken() === token && expiresAt !== undefined && Date.now() >= expiresAt) endSession()
    }
    function expired(event: Event) {
      if ((event as CustomEvent<string>).detail === token && getStoredToken() === token) endSession()
    }
    const expiresAt = readExpiry(token)
    checkExpiry()
    const timer = expiresAt === undefined ? undefined : window.setTimeout(checkExpiry, Math.min(expiresAt - Date.now(), 2147483647))
    document.addEventListener('visibilitychange', checkExpiry)
    window.addEventListener('auth-expired', expired)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkExpiry)
      window.removeEventListener('auth-expired', expired)
    }
  }, [token])

  useEffect(() => {
    if (!token || status !== 'loading' || getStoredToken() !== token) return
    const controller = new AbortController()
    authApi.getProfile(controller.signal).then(profile => {
      if (controller.signal.aborted || getStoredToken() !== token) return
      setUser(profile)
      setStatus('ready')
    }).catch(error => {
      if (controller.signal.aborted || getStoredToken() !== token) return
      if (error instanceof ApiError && [401, 403].includes(error.status)) endSession()
      else setStatus('error')
    })
    return () => controller.abort()
  }, [token, status, revision])

  useEffect(() => {
    function sessionChanged(event: StorageEvent) {
      if (event.key !== TOKEN_KEY && event.key !== null) return
      authOperation.current++
      const next = getStoredToken()
      setToken(next)
      setUser(null)
      setPasswordChanged(false)
      setStatus(next ? 'loading' : 'ready')
    }
    window.addEventListener('storage', sessionChanged)
    return () => window.removeEventListener('storage', sessionChanged)
  }, [])

  async function authenticate(operation: ReturnType<typeof authApi.login>) {
    const operationId = ++authOperation.current
    try {
      const response = await operation
      if (operationId !== authOperation.current) return { success: false, error: 'The session changed. Please sign in again.' }
      setStoredToken(response.token)
      if (getStoredToken() !== response.token) return { success: false, error: 'Allow browser storage to sign in.' }
      setToken(response.token)
      setUser(response.user)
      setPasswordChanged(false)
      setStatus('ready')
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Could not sign in.' }
    }
  }

  const value: AuthContextValue = {
    user, status, passwordChanged, isAuthenticated: Boolean(user), role: user?.role ?? 'GUEST',
    retry: () => {
      setStatus(token ? 'loading' : 'ready')
      setRevision(value => value + 1)
    },
    login: credentials => authenticate(authApi.login(credentials)),
    register: data => authenticate(authApi.register(data)),
    async updateProfile(changes) {
      if (!token || getStoredToken() !== token) throw new ApiError(401, 'Sign in again to update your profile.')
      const profile = await authApi.updateProfile(changes, token)
      if (getStoredToken() !== token) throw new ApiError(401, 'Your session changed. Sign in again.')
      setUser(profile)
    },
    async changePassword(changes) {
      if (!token || getStoredToken() !== token) throw new ApiError(401, 'Sign in again to change your password.')
      await authApi.changePassword(changes, token)
      if (getStoredToken() !== token) throw new ApiError(401, 'Your session changed. Sign in again.')
      endSession()
      setPasswordChanged(true)
    },
    logout: endSession,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
