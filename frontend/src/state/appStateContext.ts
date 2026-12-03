import { createContext, useContext } from 'react'
import type { AppStateContextValue } from './AppStateProvider'

export const AppStateContext = createContext<AppStateContextValue | null>(null)

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState должен вызываться внутри AppStateProvider')
  }
  return ctx
}
