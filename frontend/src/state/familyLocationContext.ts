import { createContext, useContext } from 'react'
import type { FamilyLocationContextValue } from './FamilyLocationProvider'

export const FamilyLocationContext = createContext<FamilyLocationContextValue | null>(null)

export function useFamilyLocation(): FamilyLocationContextValue {
  const ctx = useContext(FamilyLocationContext)
  if (!ctx) {
    throw new Error(
      'useFamilyLocation должен вызываться внутри FamilyLocationProvider',
    )
  }
  return ctx
}
