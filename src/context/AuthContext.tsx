import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { ApiError, api, tokenStore, TOKEN_CHANGE_EVENT } from '../lib/api'

export interface User {
  id: string
  email: string
  tokenVersion?: number
}

interface AuthContextValue {
  user: User | null
  accessToken: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setUser: Dispatch<SetStateAction<User | null>>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    tokenStore.get(),
  )
  const [loading, setLoading] = useState<boolean>(
    () => tokenStore.get() !== null,
  )

  useEffect(() => {
    const handleTokenChange = () => setAccessToken(tokenStore.get())
    window.addEventListener(TOKEN_CHANGE_EVENT, handleTokenChange)
    return () => window.removeEventListener(TOKEN_CHANGE_EVENT, handleTokenChange)
  }, [])

  useEffect(() => {
    if (!tokenStore.get()) {
      return
    }

    let cancelled = false

    const loadUser = async () => {
      try {
        // api() handles 401 -> single-flight refresh (stores new token) ->
        // retry /auth/me once; on refresh/retry failure it clears the token.
        const data = await api<{ user: User }>('/auth/me')
        if (!cancelled) {
          setUser(data.user)
        }
      } catch (error) {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          tokenStore.clear()
        }
        setUser(null)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadUser()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ accessToken: string; user: User }>(
      '/auth/login',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      },
    )
    tokenStore.set(data.accessToken)
    setAccessToken(data.accessToken)
    setUser(data.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api<void>('/auth/logout', { method: 'POST' })
    } catch {
      // Clear the local session even if the server is unreachable.
    } finally {
      tokenStore.clear()
      setAccessToken(null)
      setUser(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, accessToken, loading, login, logout, setUser }),
    [user, accessToken, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
