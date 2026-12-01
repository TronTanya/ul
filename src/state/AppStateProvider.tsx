import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  BADGE_DISTRICT_EXPERT_ID,
  BADGE_FIRST_SIP_ID,
  BADGE_MUSEUM_TOGETHER_ID,
  COFFEE_PROGRAM,
  DISTRICT_EXPERT_REQUIRED,
} from '../data/catalog'
import {
  applyCoffeePayment,
  applyCoffeeRedemption,
  applyDemoPreset4of6,
  clearDemoPreset4of6,
  createInitialProgress,
  getCoffeeProgressLabel,
  getReadyCoffeeCoupon,
} from './coffeeLogic'
import {
  getDistrictProgressLabel,
  getDistrictVisitedCount,
} from './districtLogic'
import { createId } from './ids'
import {
  DEMO_MUSEUM_VISIT_EVENT_ID,
  applyFamilyVisit,
  completeDemoMuseumVisit,
  getQuestStatusLabel,
  hasBadge,
  startFamilyQuest,
} from './questLogic'
import type {
  AppProgress,
  CoffeeCoupon,
  EarnedBadge,
  FamilyQuestProgress,
  PaymentOutcome,
  QuestMutationResult,
  VisitOutcome,
} from './progressTypes'
import { loadProgress, saveProgress } from './progressStorage'

type SimulatePurchaseInput = {
  placeId: string
  outcome: PaymentOutcome
  eligibleItem: boolean
  eventId?: string
}

type SimulateRedemptionInput = {
  outcome?: PaymentOutcome
  eventId?: string
}

type ConfirmVisitInput = {
  placeId: string
  outcome: VisitOutcome
  eventId?: string
  participantIds?: string[]
}

type CompleteDemoVisitInput = {
  placeId: string
  questId: string
  participantIds: readonly string[]
  eventId?: string
}

type AppStateContextValue = {
  progress: AppProgress
  coffeeStamps: number
  coffeeRequired: number
  coffeeLabel: string
  readyCoupon: CoffeeCoupon | null
  couponHistory: CoffeeCoupon[]
  quest: FamilyQuestProgress
  questStatusLabel: string
  earnedBadges: EarnedBadge[]
  hasMuseumBadge: boolean
  hasFirstSipBadge: boolean
  hasDistrictBadge: boolean
  districtVisited: number
  districtRequired: number
  districtLabel: string
  demoPresetApplied: boolean
  lastMessage: string | null
  simulatePurchase: (input: SimulatePurchaseInput) => string
  redeemReadyCoupon: (input?: SimulateRedemptionInput | string) => string
  applyDemoPreset: () => string
  clearDemoPreset: () => string
  startQuest: () => string
  confirmMuseumVisit: (input: ConfirmVisitInput) => string
  completeMuseumQuestVisit: (
    input: CompleteDemoVisitInput,
  ) => QuestMutationResult
  resetProgress: () => void
}

const AppStateContext = createContext<AppStateContextValue | null>(null)

function persist(next: AppProgress): AppProgress {
  saveProgress(next)
  return next
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<AppProgress>(() => loadProgress())
  const [lastMessage, setLastMessage] = useState<string | null>(null)
  const progressRef = useRef(progress)
  progressRef.current = progress

  const simulatePurchase = useCallback((input: SimulatePurchaseInput) => {
    const result = applyCoffeePayment(progressRef.current, {
      eventId: input.eventId?.trim() || createId('pay'),
      outcome: input.outcome,
      placeId: input.placeId,
      eligibleItem: input.eligibleItem,
      at: new Date().toISOString(),
    })
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    setLastMessage(result.message)
    return result.message
  }, [])

  const redeemReadyCoupon = useCallback(
    (input?: SimulateRedemptionInput | string) => {
      const options: SimulateRedemptionInput =
        typeof input === 'string' ? { eventId: input } : (input ?? {})
      const coupon = getReadyCoffeeCoupon(progressRef.current)
      if (!coupon) {
        const message = 'Нет купона, ожидающего погашения.'
        setLastMessage(message)
        return message
      }
      const result = applyCoffeeRedemption(progressRef.current, {
        eventId: options.eventId?.trim() || createId('redeem'),
        couponId: coupon.id,
        outcome: options.outcome ?? 'approved',
        at: new Date().toISOString(),
      })
      if (result.changed) {
        progressRef.current = result.state
        setProgress(persist(result.state))
      }
      setLastMessage(result.message)
      return result.message
    },
    [],
  )

  const applyDemoPreset = useCallback(() => {
    const result = applyDemoPreset4of6(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    setLastMessage(result.message)
    return result.message
  }, [])

  const clearDemoPreset = useCallback(() => {
    const result = clearDemoPreset4of6(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    setLastMessage(result.message)
    return result.message
  }, [])

  const startQuest = useCallback(() => {
    const result = startFamilyQuest(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    setLastMessage(result.message)
    return result.message
  }, [])

  const confirmMuseumVisit = useCallback((input: ConfirmVisitInput) => {
    const result = applyFamilyVisit(progressRef.current, {
      eventId: input.eventId?.trim() || createId('visit'),
      outcome: input.outcome,
      placeId: input.placeId,
      participantIds: input.participantIds,
      questId: 'family-museum-quest',
      at: new Date().toISOString(),
    })
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    setLastMessage(result.message)
    return result.message
  }, [])

  const completeMuseumQuestVisit = useCallback(
    (input: CompleteDemoVisitInput) => {
      const result = completeDemoMuseumVisit(progressRef.current, {
        eventId: input.eventId?.trim() || DEMO_MUSEUM_VISIT_EVENT_ID,
        placeId: input.placeId,
        questId: input.questId,
        participantIds: input.participantIds,
        at: new Date().toISOString(),
      })
      if (result.changed) {
        progressRef.current = result.state
        setProgress(persist(result.state))
      }
      setLastMessage(result.message)
      return result
    },
    [],
  )

  const resetProgress = useCallback(() => {
    const next = persist(createInitialProgress())
    progressRef.current = next
    setProgress(next)
    setLastMessage('Прогресс сброшен.')
  }, [])

  const value = useMemo<AppStateContextValue>(() => {
    const readyCoupon = getReadyCoffeeCoupon(progress)
    return {
      progress,
      coffeeStamps: progress.coffee.cycle.stamps,
      coffeeRequired: COFFEE_PROGRAM.stampsRequired,
      coffeeLabel: getCoffeeProgressLabel(progress),
      readyCoupon,
      couponHistory: progress.coffee.coupons,
      quest: progress.quest,
      questStatusLabel: getQuestStatusLabel(progress.quest.status),
      earnedBadges: progress.badges,
      hasMuseumBadge: hasBadge(progress, BADGE_MUSEUM_TOGETHER_ID),
      hasFirstSipBadge: hasBadge(progress, BADGE_FIRST_SIP_ID),
      hasDistrictBadge: hasBadge(progress, BADGE_DISTRICT_EXPERT_ID),
      districtVisited: getDistrictVisitedCount(progress),
      districtRequired: DISTRICT_EXPERT_REQUIRED,
      districtLabel: getDistrictProgressLabel(progress),
      demoPresetApplied: progress.coffee.demoPresetApplied,
      lastMessage,
      simulatePurchase,
      redeemReadyCoupon,
      applyDemoPreset,
      clearDemoPreset,
      startQuest,
      confirmMuseumVisit,
      completeMuseumQuestVisit,
      resetProgress,
    }
  }, [
    progress,
    lastMessage,
    simulatePurchase,
    redeemReadyCoupon,
    applyDemoPreset,
    clearDemoPreset,
    startQuest,
    confirmMuseumVisit,
    completeMuseumQuestVisit,
    resetProgress,
  ])

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  )
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext)
  if (!ctx) {
    throw new Error('useAppState должен вызываться внутри AppStateProvider')
  }
  return ctx
}
