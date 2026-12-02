export const PROGRESS_VERSION = 1 as const

export type PaymentOutcome = 'approved' | 'declined' | 'canceled'

export type CoffeeCouponStatus = 'ready' | 'redeemed'

export type CoffeeCoupon = {
  id: string
  /** Код для кассы. */
  code: string
  title: string
  status: CoffeeCouponStatus
  cycleId: string
  issuedAt: string
  redeemedAt: string | null
  issueEventId: string
  redeemEventId: string | null
}

export type CoffeeCycle = {
  id: string
  /** 0…stampsRequired; при ожидании погашения держим 6 из 6. */
  stamps: number
  /** ID покупок, давших отметку в этом цикле. */
  stampEventIds: string[]
  activeCouponId: string | null
}

export type CoffeeState = {
  cycle: CoffeeCycle
  coupons: CoffeeCoupon[]
  /** Явно применён ли пресет 4/6 к текущему циклу. */
  demoPresetApplied: boolean
  /**
   * Снимок основного цикла до пресета.
   * Позволяет вернуть прогресс без потери истории купонов и значков.
   */
  mainCycleSnapshot: CoffeeCycle | null
}

export type FamilyQuestStatus = 'available' | 'in_progress' | 'completed'

export type FamilyQuestProgress = {
  questId: 'family-museum-quest'
  status: FamilyQuestStatus
  startedAt: string | null
  completedAt: string | null
  completionEventId: string | null
  /** Участники, зафиксированные при успешном визите. */
  participantIds: string[]
}

export type EarnedBadge = {
  badgeId: string
  earnedAt: string
  /** Семейный квест или null для кофейных / районных значков. */
  questId: 'family-museum-quest' | null
  eventId: string
}

/** Прогресс «Знатока района»: уникальные места по подтверждённым событиям. */
export type DistrictProgress = {
  visitedPlaceIds: string[]
  /** ID событий, уже учтённых для района (дедупликация). */
  creditEventIds: string[]
}

/** Уровни и серии оплат улыбкой. */
export type ActivityProgress = {
  /** Сколько одобренных оплат улыбкой засчитано. */
  smilePayments: number
  /** Дни с оплатой улыбкой (по Якутску), «YYYY-MM-DD», по возрастанию. */
  paymentDays: string[]
  /** Включена демо-серия для показа. */
  demoStreakApplied: boolean
  /** Последние одобренные оплаты улыбкой (для челленджей недели). */
  recentPayments: SmilePaymentRecord[]
}

/** Одобренная оплата улыбкой у партнёра. */
export type SmilePaymentRecord = {
  eventId: string
  placeId: string
  at: string
}

export type AppProgress = {
  version: typeof PROGRESS_VERSION
  /** Все обработанные ID платежей, погашений и визитов (дедупликация). */
  processedEventIds: string[]
  coffee: CoffeeState
  quest: FamilyQuestProgress
  district: DistrictProgress
  activity: ActivityProgress
  badges: EarnedBadge[]
}

export type CoffeePaymentEvent = {
  eventId: string
  outcome: PaymentOutcome
  placeId: string
  /** Подходящий напиток для программы отметок. */
  eligibleItem: boolean
  at: string
}

export type CoffeeRedeemEvent = {
  eventId: string
  couponId: string
  at: string
  /** Подтверждение, отказ или отмена погашения. */
  outcome: PaymentOutcome
}

export type CoffeeMutationResult = {
  state: AppProgress
  message: string
  changed: boolean
}

export type VisitOutcome = 'approved' | 'declined' | 'canceled'

export type FamilyVisitEvent = {
  eventId: string
  outcome: VisitOutcome
  placeId: string
  at: string
  /** Опционально: участники визита для валидации. */
  participantIds?: string[]
  questId?: 'family-museum-quest'
}

export type QuestMutationResult = {
  state: AppProgress
  message: string
  changed: boolean
  /** Успешное завершение с выдачей/наличием значка. */
  completed?: boolean
  /** Ошибка валидации или сбоя — UI может предложить повтор. */
  error?: boolean
}
