import { createContext, useContext } from 'react'
import type { KidsLinkValue } from './KidsLinkProvider'

export const KidsLinkContext = createContext<KidsLinkValue | null>(null)

export function useKidsLink(): KidsLinkValue {
  const ctx = useContext(KidsLinkContext)
  if (!ctx) throw new Error('useKidsLink outside KidsLinkProvider')
  return ctx
}
