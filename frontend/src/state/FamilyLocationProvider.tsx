import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { NELLI_ID, type DemoPhoneSnapshot } from '@shared/data/family'
import {
  FamilyLocationAbortedError,
  createDemoSnapshot,
  createStaleDemoSnapshot,
  formatSnapshotAgeLabel,
  getPhoneLocationViewStateForMember,
  simulateDemoPhoneRefresh,
  type FamilyLocationState,
  type PhoneLocationViewState,
} from './familyLocation'
import {
  loadFamilyLocation,
  saveFamilyLocation,
} from './familyLocationStorage'

type FamilyLocationContextValue = {
  sharingEnabled: boolean
  /** Снимок выбранного ребёнка (совместимость). */
  snapshot: DemoPhoneSnapshot | null
  unavailable: boolean
  viewState: PhoneLocationViewState
  ageLabel: string | null
  refreshPending: boolean
  selectedParticipantId: string
  setSelectedParticipantId: (id: string) => void
  getSnapshot: (participantId: string) => DemoPhoneSnapshot | null
  getViewState: (participantId: string) => PhoneLocationViewState
  getAgeLabel: (participantId: string) => string | null
  setSharingEnabled: (enabled: boolean) => void
  refreshDemoPosition: (participantId?: string) => Promise<void>
  debugSetSnapshot: (snapshot: DemoPhoneSnapshot | null) => void
  debugSetUnavailable: (value: boolean) => void
}

const FamilyLocationContext =
  createContext<FamilyLocationContextValue | null>(null)

function persist(next: FamilyLocationState): FamilyLocationState {
  saveFamilyLocation(next)
  return next
}

export function FamilyLocationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FamilyLocationState>(() =>
    loadFamilyLocation(),
  )
  const [selectedParticipantId, setSelectedParticipantId] = useState(NELLI_ID)
  const [refreshPending, setRefreshPending] = useState(false)
  const [nowTick, setNowTick] = useState(() => Date.now())
  const abortRef = useRef<AbortController | null>(null)
  const sharingRef = useRef(state.sharingEnabled)
  sharingRef.current = state.sharingEnabled

  const setSharingEnabled = useCallback((enabled: boolean) => {
    if (!enabled) {
      abortRef.current?.abort()
      abortRef.current = null
      setRefreshPending(false)
    }

    setState((prev) => {
      let snapshots = prev.snapshots
      if (enabled && Object.keys(snapshots).length === 0) {
        snapshots = {
          [NELLI_ID]: createDemoSnapshot({
            participantId: NELLI_ID,
            capturedAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
          }),
        }
      }
      return persist({
        ...prev,
        sharingEnabled: enabled,
        snapshots,
      })
    })
    setNowTick(Date.now())
  }, [])

  const refreshDemoPosition = useCallback(
    async (participantId = selectedParticipantId) => {
      if (!sharingRef.current) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setRefreshPending(true)

      try {
        const next = await simulateDemoPhoneRefresh(
          participantId,
          controller.signal,
        )
        if (controller.signal.aborted || !sharingRef.current) return
        setState((prev) => {
          if (!prev.sharingEnabled) return prev
          return persist({
            ...prev,
            unavailableById: {
              ...prev.unavailableById,
              [participantId]: false,
            },
            snapshots: {
              ...prev.snapshots,
              [participantId]: next,
            },
          })
        })
        setNowTick(Date.now())
      } catch (error) {
        if (error instanceof FamilyLocationAbortedError) return
        setState((prev) => {
          if (!prev.sharingEnabled) return prev
          return persist({
            ...prev,
            unavailableById: {
              ...prev.unavailableById,
              [participantId]: true,
            },
          })
        })
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null
          setRefreshPending(false)
        }
      }
    },
    [selectedParticipantId],
  )

  const debugSetSnapshot = useCallback((snapshot: DemoPhoneSnapshot | null) => {
    setState((prev) => {
      if (!snapshot) {
        const { [selectedParticipantId]: _removed, ...rest } = prev.snapshots
        void _removed
        return persist({ ...prev, snapshots: rest })
      }
      return persist({
        ...prev,
        snapshots: { ...prev.snapshots, [snapshot.participantId]: snapshot },
        unavailableById: {
          ...prev.unavailableById,
          [snapshot.participantId]: false,
        },
      })
    })
    setNowTick(Date.now())
  }, [selectedParticipantId])

  const debugSetUnavailable = useCallback(
    (value: boolean) => {
      setState((prev) =>
        persist({
          ...prev,
          unavailableById: {
            ...prev.unavailableById,
            [selectedParticipantId]: value,
          },
        }),
      )
    },
    [selectedParticipantId],
  )

  const getSnapshot = useCallback(
    (participantId: string) => state.snapshots[participantId] ?? null,
    [state.snapshots],
  )

  const getViewState = useCallback(
    (participantId: string) =>
      getPhoneLocationViewStateForMember(state, participantId, nowTick),
    [state, nowTick],
  )

  const getAgeLabel = useCallback(
    (participantId: string) => {
      if (!state.sharingEnabled) return null
      if (state.unavailableById[participantId]) return null
      const snapshot = state.snapshots[participantId]
      if (!snapshot) return null
      return formatSnapshotAgeLabel(snapshot, nowTick)
    },
    [state, nowTick],
  )

  const snapshot = state.snapshots[selectedParticipantId] ?? null
  const unavailable = state.unavailableById[selectedParticipantId] === true
  const viewState = getPhoneLocationViewStateForMember(
    state,
    selectedParticipantId,
    nowTick,
  )
  const ageLabel = getAgeLabel(selectedParticipantId)

  const value = useMemo(
    () => ({
      sharingEnabled: state.sharingEnabled,
      snapshot,
      unavailable,
      viewState,
      ageLabel,
      refreshPending,
      selectedParticipantId,
      setSelectedParticipantId,
      getSnapshot,
      getViewState,
      getAgeLabel,
      setSharingEnabled,
      refreshDemoPosition,
      debugSetSnapshot,
      debugSetUnavailable,
    }),
    [
      state.sharingEnabled,
      snapshot,
      unavailable,
      viewState,
      ageLabel,
      refreshPending,
      selectedParticipantId,
      getSnapshot,
      getViewState,
      getAgeLabel,
      setSharingEnabled,
      refreshDemoPosition,
      debugSetSnapshot,
      debugSetUnavailable,
    ],
  )

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return
    ;(
      window as unknown as {
        __familyLocationTest?: {
          setSharingEnabled: (enabled: boolean) => void
          debugSetSnapshot: (snapshot: DemoPhoneSnapshot | null) => void
          debugSetUnavailable: (value: boolean) => void
          refreshDemoPosition: () => Promise<void>
          createStaleDemoSnapshot: typeof createStaleDemoSnapshot
        }
      }
    ).__familyLocationTest = {
      setSharingEnabled,
      debugSetSnapshot,
      debugSetUnavailable,
      refreshDemoPosition,
      createStaleDemoSnapshot,
    }
  }, [
    setSharingEnabled,
    debugSetSnapshot,
    debugSetUnavailable,
    refreshDemoPosition,
  ])

  return (
    <FamilyLocationContext.Provider value={value}>
      {children}
    </FamilyLocationContext.Provider>
  )
}

export function useFamilyLocation(): FamilyLocationContextValue {
  const ctx = useContext(FamilyLocationContext)
  if (!ctx) {
    throw new Error(
      'useFamilyLocation должен вызываться внутри FamilyLocationProvider',
    )
  }
  return ctx
}
