import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { DemoPurchaseRecord } from '@shared/data/family'
import {
  createChildPurchaseSeed,
  getApprovedPurchasesForMember,
  getLatestApprovedPurchase,
  getPurchaseViewState,
  type FamilyPurchaseState,
  type PurchaseViewState,
} from './familyPurchases'
import {
  loadFamilyPurchases,
  saveFamilyPurchases,
} from './familyPurchaseStorage'

type FamilyPurchaseContextValue = {
  selectedParticipantId: string
  setSelectedParticipantId: (id: string) => void
  purchaseAccessEnabled: boolean
  purchaseViewState: PurchaseViewState
  latestPurchase: DemoPurchaseRecord | null
  purchases: DemoPurchaseRecord[]
  getPurchases: (participantId: string) => DemoPurchaseRecord[]
  getLatestPurchase: (participantId: string) => DemoPurchaseRecord | null
  getPurchaseViewStateFor: (participantId: string) => PurchaseViewState
  setPurchaseAccessEnabled: (enabled: boolean) => void
  clearSelectedMemberHistory: () => void
  seedSelectedMemberPurchase: () => void
  /** @deprecated */
  seedNelliDemoPurchase: () => void
}

const FamilyPurchaseContext =
  createContext<FamilyPurchaseContextValue | null>(null)

function persist(next: FamilyPurchaseState): FamilyPurchaseState {
  saveFamilyPurchases(next)
  return next
}

export function FamilyPurchaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FamilyPurchaseState>(() =>
    loadFamilyPurchases(),
  )

  const setSelectedParticipantId = useCallback((id: string) => {
    setState((prev) =>
      persist({
        ...prev,
        selectedParticipantId: id,
      }),
    )
  }, [])

  const setPurchaseAccessEnabled = useCallback((enabled: boolean) => {
    setState((prev) =>
      persist({
        ...prev,
        purchaseAccessEnabled: enabled,
      }),
    )
  }, [])

  const clearSelectedMemberHistory = useCallback(() => {
    setState((prev) =>
      persist({
        ...prev,
        history: prev.history.filter(
          (item) => item.participantId !== prev.selectedParticipantId,
        ),
      }),
    )
  }, [])

  const seedSelectedMemberPurchase = useCallback(() => {
    setState((prev) => {
      const seed = createChildPurchaseSeed(prev.selectedParticipantId)
      return persist({
        ...prev,
        history: [...prev.history, seed],
      })
    })
  }, [])

  const getPurchases = useCallback(
    (participantId: string) =>
      getApprovedPurchasesForMember(state.history, participantId),
    [state.history],
  )

  const getLatestPurchase = useCallback(
    (participantId: string) =>
      getLatestApprovedPurchase(state.history, participantId),
    [state.history],
  )

  const getPurchaseViewStateFor = useCallback(
    (participantId: string): PurchaseViewState => {
      if (!state.purchaseAccessEnabled) return 'disabled'
      return getLatestApprovedPurchase(state.history, participantId)
        ? 'ready'
        : 'empty'
    },
    [state.purchaseAccessEnabled, state.history],
  )

  const latestPurchase = getLatestApprovedPurchase(
    state.history,
    state.selectedParticipantId,
  )
  const purchases = getApprovedPurchasesForMember(
    state.history,
    state.selectedParticipantId,
  )
  const purchaseViewState = getPurchaseViewState(state)

  const value = useMemo(
    () => ({
      selectedParticipantId: state.selectedParticipantId,
      setSelectedParticipantId,
      purchaseAccessEnabled: state.purchaseAccessEnabled,
      purchaseViewState,
      latestPurchase:
        purchaseViewState === 'ready' ? latestPurchase : null,
      purchases: purchaseViewState === 'disabled' ? [] : purchases,
      getPurchases,
      getLatestPurchase,
      getPurchaseViewStateFor,
      setPurchaseAccessEnabled,
      clearSelectedMemberHistory,
      seedSelectedMemberPurchase,
      seedNelliDemoPurchase: seedSelectedMemberPurchase,
    }),
    [
      state.selectedParticipantId,
      state.purchaseAccessEnabled,
      purchaseViewState,
      latestPurchase,
      purchases,
      setSelectedParticipantId,
      getPurchases,
      getLatestPurchase,
      getPurchaseViewStateFor,
      setPurchaseAccessEnabled,
      clearSelectedMemberHistory,
      seedSelectedMemberPurchase,
    ],
  )

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return
    ;(
      window as unknown as {
        __familyPurchaseTest?: {
          setPurchaseAccessEnabled: (enabled: boolean) => void
          clearSelectedMemberHistory: () => void
          seedNelliDemoPurchase: () => void
        }
      }
    ).__familyPurchaseTest = {
      setPurchaseAccessEnabled,
      clearSelectedMemberHistory,
      seedNelliDemoPurchase: seedSelectedMemberPurchase,
    }
  }, [
    setPurchaseAccessEnabled,
    clearSelectedMemberHistory,
    seedSelectedMemberPurchase,
  ])

  return (
    <FamilyPurchaseContext.Provider value={value}>
      {children}
    </FamilyPurchaseContext.Provider>
  )
}

export function useFamilyPurchases(): FamilyPurchaseContextValue {
  const ctx = useContext(FamilyPurchaseContext)
  if (!ctx) {
    throw new Error(
      'useFamilyPurchases должен вызываться внутри FamilyPurchaseProvider',
    )
  }
  return ctx
}
