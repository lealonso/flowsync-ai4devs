import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import * as api from '@/lib/api'
import type { User } from '@/lib/api'

const TOKEN_STORAGE_KEY = 'flowsync_token'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (input: { email: string; password: string }) => Promise<void>
  signup: (input: {
    email: string
    password: string
    passwordConfirmation: string
  }) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  )
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (!storedToken) {
      setIsLoading(false)
      return
    }

    api
      .fetchProfile(storedToken)
      .then(setUser)
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY)
        setToken(null)
        setUser(null)
      })
      .finally(() => setIsLoading(false))
    // Runs once on mount to hydrate a persisted session. login/signup already
    // resolve `user` from their own response, so they must not retrigger this.
  }, [])

  const persistSession = useCallback((result: api.AuthResult) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, result.token)
    setToken(result.token)
    setUser(result.user)
  }, [])

  const login = useCallback<AuthContextValue['login']>(
    async (input) => {
      const result = await api.login(input)
      persistSession(result)
    },
    [persistSession],
  )

  const signup = useCallback<AuthContextValue['signup']>(
    async (input) => {
      const result = await api.signup(input)
      persistSession(result)
    },
    [persistSession],
  )

  const logout = useCallback(async () => {
    if (token) {
      await api.logout(token).catch(() => {})
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setUser(null)
  }, [token])

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
