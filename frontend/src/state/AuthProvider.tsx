import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  loadAuthenticated,
  saveAuthenticated,
  SBER_PROFILE,
  type SberProfile,
} from './authStorage'
import { AuthContext } from './authContext'

export type AuthContextValue = {
  isAuthenticated: boolean
  profile: SberProfile | null
  loginWithSberId: () => Promise<void>
  logout: () => void
}

const LOGIN_DELAY_MS = 1400

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    loadAuthenticated(),
  )

  const loginWithSberId = useCallback(async () => {
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, LOGIN_DELAY_MS)
    })
    saveAuthenticated(true)
    setIsAuthenticated(true)
  }, [])

  const logout = useCallback(() => {
    saveAuthenticated(false)
    setIsAuthenticated(false)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated,
      profile: isAuthenticated ? SBER_PROFILE : null,
      loginWithSberId,
      logout,
    }),
    [isAuthenticated, loginWithSberId, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

