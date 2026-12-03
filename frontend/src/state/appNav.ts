import { createContext, useContext } from 'react'
import type { AppNavContextValue } from './AppNavContext'

export const AppNavContext = createContext<AppNavContextValue | null>(null)

export function useAppNav(): AppNavContextValue {
  const ctx = useContext(AppNavContext)
  if (!ctx) {
    throw new Error('useAppNav должен вызываться внутри AppNavProvider')
  }
  return ctx
}
