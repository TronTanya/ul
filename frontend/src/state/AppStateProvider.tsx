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
import {
  BADGE_DISTRICT_EXPERT_ID,
  BADGE_FIRST_SIP_ID,
  BADGE_MUSEUM_TOGETHER_ID,
  COFFEE_PROGRAM,
  DISTRICT_EXPERT_REQUIRED,
} from '@shared/data/catalog'
import {
  applyCoffeePayment,
  applyCoffeeRedemption,
  applyDemoPreset4of6,
  clearDemoPreset4of6,
  createInitialProgress,
  getCoffeeProgressLabel,
  getReadyCoffeeCoupon,
} from '@shared/state/coffeeLogic'
import {
  applyDemoStreak,
  getLevelInfo,
  getStreakInfo,
  type LevelInfo,
  type StreakInfo,
} from '@shared/state/activityLogic'
import {
  getDistrictProgressLabel,
  getDistrictVisitedCount,
} from '@shared/state/districtLogic'
import { createId } from '@shared/state/ids'
import {
  DEMO_MUSEUM_VISIT_EVENT_ID,
  applyFamilyVisit,
  completeDemoMuseumVisit,
  getQuestStatusLabel,
  hasBadge,
  startFamilyQuest,
} from '@shared/state/questLogic'
import type {
  AppProgress,
  CoffeeCoupon,
  EarnedBadge,
  FamilyQuestProgress,
  PaymentOutcome,
  QuestMutationResult,
  VisitOutcome,
} from '@shared/state/progressTypes'
import { loadProgress, saveProgress } from './progressStorage'
import {
  createServerSync,
  type ServerCommand,
  type ServerSync,
} from '../api/serverSync'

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
  /** Уровень по числу оплат улыбкой. */
  levelInfo: LevelInfo
  /** Серия дней с оплатой улыбкой. */
  streakInfo: StreakInfo
  demoStreakApplied: boolean
  lastMessage: string | null
  simulatePurchase: (input: SimulatePurchaseInput) => string
  redeemReadyCoupon: (input?: SimulateRedemptionInput | string) => string
  applyDemoPreset: () => string
  clearDemoPreset: () => string
  applyDemoStreakPreset: () => string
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
  const syncRef = useRef<ServerSync | null>(null)

  // Сервер — источник истины, если задан VITE_API_URL.
  useEffect(() => {
    const sync = createServerSync({
      onState: (state) => {
        progressRef.current = state
        setProgress(persist(state))
      },
    })
    if (!sync) return
    syncRef.current = sync
    sync.start()
    return () => {
      sync.stop()
      syncRef.current = null
    }
  }, [])

  const send = useCallback((command: ServerCommand) => {
    syncRef.current?.enqueue(command)
  }, [])

  const simulatePurchase = useCallback((input: SimulatePurchaseInput) => {
    const eventId = input.eventId?.trim() || createId('pay')
    const result = applyCoffeePayment(progressRef.current, {
      eventId,
      outcome: input.outcome,
      placeId: input.placeId,
      eligibleItem: input.eligibleItem,
      at: new Date().toISOString(),
    })
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
    }
    send({
      path: '/api/coffee/payments',
      body: {
        eventId,
        outcome: input.outcome,
        placeId: input.placeId,
        eligibleItem: input.eligibleItem,
      },
    })
    setLastMessage(result.message)
    return result.message
  }, [send])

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
      const eventId = options.eventId?.trim() || createId('redeem')
      const outcome = options.outcome ?? 'approved'
      const result = applyCoffeeRedemption(progressRef.current, {
        eventId,
        couponId: coupon.id,
        outcome,
        at: new Date().toISOString(),
      })
      if (result.changed) {
        progressRef.current = result.state
        setProgress(persist(result.state))
      }
      send({ path: '/api/coffee/redemptions', body: { eventId, outcome } })
      setLastMessage(result.message)
      return result.message
    },
    [send],
  )

  const applyDemoPreset = useCallback(() => {
    const result = applyDemoPreset4of6(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
      send({ path: '/api/coffee/demo-preset', body: { enabled: true } })
    }
    setLastMessage(result.message)
    return result.message
  }, [send])

  const clearDemoPreset = useCallback(() => {
    const result = clearDemoPreset4of6(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
      send({ path: '/api/coffee/demo-preset', body: { enabled: false } })
    }
    setLastMessage(result.message)
    return result.message
  }, [send])

  const applyDemoStreakPreset = useCallback(() => {
    const result = applyDemoStreak(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
      send({ path: '/api/activity/demo-streak', body: {} })
    }
    setLastMessage(result.message)
    return result.message
  }, [send])

  const startQuest = useCallback(() => {
    const result = startFamilyQuest(progressRef.current)
    if (result.changed) {
      progressRef.current = result.state
      setProgress(persist(result.state))
      send({ path: '/api/quest/start', body: {} })
    }
    setLastMessage(result.message)
    return result.message
  }, [send])

  const confirmMuseumVisit = useCallback((input: ConfirmVisitInput) => {
    const eventId = input.eventId?.trim() || createId('visit')
    const result = applyFamilyVisit(progressRef.current, {
      eventId,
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
    send({
      path: '/api/quest/visits',
      body: {
        eventId,
        outcome: input.outcome,
        placeId: input.placeId,
        participantIds: input.participantIds,
      },
    })
    setLastMessage(result.message)
    return result.message
  }, [send])

  const completeMuseumQuestVisit = useCallback(
    (input: CompleteDemoVisitInput) => {
      const eventId = input.eventId?.trim() || DEMO_MUSEUM_VISIT_EVENT_ID
      const result = completeDemoMuseumVisit(progressRef.current, {
        eventId,
        placeId: input.placeId,
        questId: input.questId,
        participantIds: input.participantIds,
        at: new Date().toISOString(),
      })
      if (result.changed) {
        progressRef.current = result.state
        setProgress(persist(result.state))
        send({
          path: '/api/quest/demo-visit',
          body: {
            eventId,
            placeId: input.placeId,
            questId: input.questId,
            participantIds: [...input.participantIds],
          },
        })
      }
      setLastMessage(result.message)
      return result
    },
    [send],
  )

  const resetProgress = useCallback(() => {
    const next = persist(createInitialProgress())
    progressRef.current = next
    setProgress(next)
    send({ path: '/api/progress/reset', body: {} })
    setLastMessage('Прогресс сброшен.')
  }, [send])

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
      levelInfo: getLevelInfo(progress),
      streakInfo: getStreakInfo(progress),
      demoStreakApplied: progress.activity.demoStreakApplied,
      lastMessage,
      simulatePurchase,
      redeemReadyCoupon,
      applyDemoPreset,
      clearDemoPreset,
      applyDemoStreakPreset,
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
    applyDemoStreakPreset,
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
