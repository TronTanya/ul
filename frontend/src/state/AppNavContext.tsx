import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_CITY_ID } from '@shared/data/catalog'
import { NELLI_ID } from '@shared/data/family'
import { requestMapFocus } from '../map/session'
import { DEFAULT_TAB, type TabId } from '../navigation/tabs'

/** Экраны поверх вкладки — не отдельные пункты нижней навигации. */
export type OverlayId = 'coffee' | 'family' | null

/** Детали внутри экрана «Семья». */
export type FamilyPanelId =
  | 'participant'
  | 'location'
  | 'purchase'
  | 'settings'
  | 'notifications'
  | 'quest'
  | null

type GoToMapOptions = {
  /** Вернуться на экран квеста с сохранённым выбором участников. */
  returnToQuest?: boolean
}

type OpenCoffeeOptions = {
  /** ID партнёра программы — для возврата на карточку места. */
  placeId?: string
}

type CoffeeOrigin = {
  tab: TabId
  placeId: string | null
}

type AppNavContextValue = {
  activeTab: TabId
  setActiveTab: (tab: TabId) => void
  overlay: OverlayId
  openCoffee: (opts?: OpenCoffeeOptions) => void
  openProfile: () => void
  closeOverlay: () => void
  coffeeOrigin: CoffeeOrigin | null
  cityId: string
  setCityId: (cityId: string) => void
  citySelectorOpen: boolean
  openCitySelector: () => void
  closeCitySelector: () => void
  goToMap: (placeId?: string, opts?: GoToMapOptions) => void
  goToFamily: (opts?: { focusQuest?: boolean; panel?: FamilyPanelId }) => void
  familyPanel: FamilyPanelId
  familyMemberId: string
  openFamilyMember: (memberId: string) => void
  openFamilyPanel: (
    panel: Exclude<FamilyPanelId, null>,
    opts?: { memberId?: string },
  ) => void
  closeFamilyPanel: () => void
  mapFocusNonce: number
}

const AppNavContext = createContext<AppNavContextValue | null>(null)

export function AppNavProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTabState] = useState<TabId>(DEFAULT_TAB)
  const [overlay, setOverlay] = useState<OverlayId>(null)
  const [cityId, setCityId] = useState(DEFAULT_CITY_ID)
  const [citySelectorOpen, setCitySelectorOpen] = useState(false)
  const [mapFocusNonce, setMapFocusNonce] = useState(0)
  const [familyPanel, setFamilyPanel] = useState<FamilyPanelId>(null)
  const [familyMemberId, setFamilyMemberId] = useState(NELLI_ID)
  const [pendingFamilyPanel, setPendingFamilyPanel] =
    useState<FamilyPanelId>(null)
  const [coffeeOrigin, setCoffeeOrigin] = useState<CoffeeOrigin | null>(null)

  const setActiveTab = useCallback(
    (tab: TabId) => {
      setCoffeeOrigin(null)
      setCitySelectorOpen(false)

      // Уход с квеста на карту запоминает возврат; pending не сбрасываем
      // при смене вкладки — его забирает goToFamily / явные open*.
      if (tab === 'map' && overlay === 'family' && familyPanel === 'quest') {
        setPendingFamilyPanel('quest')
      }

      setFamilyPanel(null)
      setOverlay(null)
      setActiveTabState(tab)
    },
    [familyPanel, overlay],
  )

  const openCoffee = useCallback(
    (opts?: OpenCoffeeOptions) => {
      setCitySelectorOpen(false)
      setFamilyPanel(null)
      setPendingFamilyPanel(null)
      const originTab: TabId =
        activeTab === 'map' ||
        activeTab === 'collection' ||
        activeTab === 'profile'
          ? activeTab
          : 'home'
      setCoffeeOrigin({
        tab: originTab,
        placeId: opts?.placeId ?? null,
      })
      setOverlay('coffee')
    },
    [activeTab],
  )

  const openProfile = useCallback(() => {
    setCitySelectorOpen(false)
    setFamilyPanel(null)
    setCoffeeOrigin(null)
    setPendingFamilyPanel(null)
    setOverlay(null)
    setActiveTabState('profile')
  }, [])

  const closeOverlay = useCallback(() => {
    const origin = coffeeOrigin
    const currentOverlay = overlay
    setOverlay(null)
    setCoffeeOrigin(null)

    if (currentOverlay === 'family') {
      setFamilyPanel(null)
      return
    }

    if (currentOverlay !== 'coffee' || !origin) {
      return
    }

    if (origin.tab === 'map') {
      if (origin.placeId) {
        requestMapFocus(origin.placeId)
        setMapFocusNonce((nonce) => nonce + 1)
      }
      setActiveTabState('map')
      return
    }
    setActiveTabState(origin.tab)
  }, [coffeeOrigin, overlay])

  const openCitySelector = useCallback(() => {
    setCitySelectorOpen(true)
  }, [])

  const closeCitySelector = useCallback(() => {
    setCitySelectorOpen(false)
  }, [])

  const openFamilyMember = useCallback((memberId: string) => {
    setCoffeeOrigin(null)
    setCitySelectorOpen(false)
    setPendingFamilyPanel(null)
    setFamilyMemberId(memberId)
    setFamilyPanel('participant')
    setOverlay('family')
  }, [])

  const openFamilyPanel = useCallback(
    (panel: Exclude<FamilyPanelId, null>, opts?: { memberId?: string }) => {
      setCoffeeOrigin(null)
      setCitySelectorOpen(false)
      setPendingFamilyPanel(null)
      if (opts?.memberId) {
        setFamilyMemberId(opts.memberId)
      }
      setFamilyPanel(panel)
      setOverlay('family')
    },
    [],
  )

  const closeFamilyPanel = useCallback(() => {
    setFamilyPanel(null)
    setPendingFamilyPanel(null)
  }, [])

  const goToMap = useCallback(
    (placeId?: string, opts?: GoToMapOptions) => {
      if (opts?.returnToQuest || familyPanel === 'quest') {
        setPendingFamilyPanel('quest')
      }
      if (placeId) {
        requestMapFocus(placeId)
        setMapFocusNonce((nonce) => nonce + 1)
      }
      setCoffeeOrigin(null)
      setCitySelectorOpen(false)
      setFamilyPanel(null)
      setOverlay(null)
      setActiveTabState('map')
    },
    [familyPanel],
  )

  const goToFamily = useCallback(
    (opts?: { focusQuest?: boolean; panel?: FamilyPanelId }) => {
      setCoffeeOrigin(null)
      setCitySelectorOpen(false)

      const panel =
        opts?.panel ??
        (opts?.focusQuest ? 'quest' : null) ??
        pendingFamilyPanel

      setPendingFamilyPanel(null)
      setFamilyPanel(panel)
      setOverlay('family')
    },
    [pendingFamilyPanel],
  )

  const value = useMemo(
    () => ({
      activeTab,
      setActiveTab,
      overlay,
      openCoffee,
      openProfile,
      closeOverlay,
      coffeeOrigin,
      cityId,
      setCityId,
      citySelectorOpen,
      openCitySelector,
      closeCitySelector,
      goToMap,
      goToFamily,
      familyPanel,
      familyMemberId,
      openFamilyMember,
      openFamilyPanel,
      closeFamilyPanel,
      mapFocusNonce,
    }),
    [
      activeTab,
      setActiveTab,
      overlay,
      openCoffee,
      openProfile,
      closeOverlay,
      coffeeOrigin,
      cityId,
      citySelectorOpen,
      openCitySelector,
      closeCitySelector,
      goToMap,
      goToFamily,
      familyPanel,
      familyMemberId,
      openFamilyMember,
      openFamilyPanel,
      closeFamilyPanel,
      mapFocusNonce,
    ],
  )

  return (
    <AppNavContext.Provider value={value}>{children}</AppNavContext.Provider>
  )
}

export function useAppNav(): AppNavContextValue {
  const ctx = useContext(AppNavContext)
  if (!ctx) {
    throw new Error('useAppNav должен вызываться внутри AppNavProvider')
  }
  return ctx
}
