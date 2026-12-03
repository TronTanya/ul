import { createContext, useContext } from 'react'
import type { FamilyPurchaseContextValue } from './FamilyPurchaseProvider'

export const FamilyPurchaseContext = createContext<FamilyPurchaseContextValue | null>(null)

export function useFamilyPurchases(): FamilyPurchaseContextValue {
  const ctx = useContext(FamilyPurchaseContext)
  if (!ctx) {
    throw new Error(
      'useFamilyPurchases должен вызываться внутри FamilyPurchaseProvider',
    )
  }
  return ctx
}
