/** Проверка и нормализация сохранённого прогресса (клиент и сервер). */
import { createEmptyCycle } from './coffeeLogic'
import { createInitialDistrictProgress } from './districtLogic'
import { createInitialActivity, RECENT_PAYMENTS_LIMIT } from './activityLogic'
import { createInitialQuestProgress } from './questLogic'
import type {
  AppProgress,
  CoffeeCoupon,
  CoffeeCycle,
  CoffeeState,
  ActivityProgress,
  DistrictProgress,
  EarnedBadge,
  FamilyQuestProgress,
} from './progressTypes'
import { PROGRESS_VERSION } from './progressTypes'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function readStringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null
  if (!value.every((item) => typeof item === 'string')) return null
  return value
}

function normalizeCoupon(raw: unknown): CoffeeCoupon | null {
  if (!isObject(raw)) return null
  const id = readString(raw.id)
  const code = readString(raw.code)
  const title = readString(raw.title)
  const status = raw.status === 'ready' || raw.status === 'redeemed' ? raw.status : null
  const cycleId = readString(raw.cycleId)
  const issuedAt = readString(raw.issuedAt)
  const issueEventId = readString(raw.issueEventId)
  if (!id || !code || !title || !status || !cycleId || !issuedAt || !issueEventId) {
    return null
  }
  return {
    id,
    code,
    title,
    status,
    cycleId,
    issuedAt,
    redeemedAt: readString(raw.redeemedAt),
    issueEventId,
    redeemEventId: readString(raw.redeemEventId),
  }
}

function normalizeCycle(raw: unknown): CoffeeCycle | null {
  if (!isObject(raw)) return null
  const id = readString(raw.id)
  const stamps =
    typeof raw.stamps === 'number' && Number.isFinite(raw.stamps)
      ? Math.max(0, Math.min(6, Math.floor(raw.stamps)))
      : null
  const stampEventIds = readStringArray(raw.stampEventIds)
  if (!id || stamps === null || !stampEventIds) return null
  return {
    id,
    stamps,
    stampEventIds,
    activeCouponId: readString(raw.activeCouponId),
  }
}

function normalizeCoffee(raw: unknown): CoffeeState | null {
  if (!isObject(raw)) return null
  const cycle = normalizeCycle(raw.cycle) ?? createEmptyCycle()
  const couponsRaw = Array.isArray(raw.coupons) ? raw.coupons : []
  const coupons: CoffeeCoupon[] = []
  for (const item of couponsRaw) {
    const coupon = normalizeCoupon(item)
    if (coupon) coupons.push(coupon)
  }
  return {
    cycle,
    coupons,
    demoPresetApplied: raw.demoPresetApplied === true,
    mainCycleSnapshot: normalizeCycle(raw.mainCycleSnapshot),
  }
}

function normalizeQuest(raw: unknown): FamilyQuestProgress {
  const fallback = createInitialQuestProgress()
  if (!isObject(raw)) return fallback
  const status =
    raw.status === 'available' ||
    raw.status === 'in_progress' ||
    raw.status === 'completed'
      ? raw.status
      : fallback.status
  const participantIds = readStringArray(raw.participantIds) ?? []
  return {
    questId: 'family-museum-quest',
    status,
    startedAt: readString(raw.startedAt),
    completedAt: readString(raw.completedAt),
    completionEventId: readString(raw.completionEventId),
    participantIds,
  }
}

function normalizeBadges(raw: unknown): EarnedBadge[] {
  if (!Array.isArray(raw)) return []
  const out: EarnedBadge[] = []
  for (const item of raw) {
    if (!isObject(item)) continue
    const badgeId = readString(item.badgeId)
    const earnedAt = readString(item.earnedAt)
    const eventId = readString(item.eventId)
    if (!badgeId || !earnedAt || !eventId) continue
    const questId =
      item.questId === 'family-museum-quest' ? 'family-museum-quest' : null
    if (item.questId != null && item.questId !== 'family-museum-quest') continue
    out.push({
      badgeId,
      earnedAt,
      questId,
      eventId,
    })
  }
  return out
}

function normalizeDistrict(raw: unknown): DistrictProgress {
  const fallback = createInitialDistrictProgress()
  if (!isObject(raw)) return fallback
  const visitedPlaceIds = readStringArray(raw.visitedPlaceIds) ?? []
  const creditEventIds = readStringArray(raw.creditEventIds) ?? []
  return {
    visitedPlaceIds: [...new Set(visitedPlaceIds)],
    creditEventIds: [...new Set(creditEventIds)],
  }
}

function normalizeActivity(raw: unknown): ActivityProgress {
  const fallback = createInitialActivity()
  if (!isObject(raw)) return fallback
  const payments =
    typeof raw.smilePayments === 'number' && Number.isFinite(raw.smilePayments)
      ? Math.max(0, Math.floor(raw.smilePayments))
      : 0
  const days = (readStringArray(raw.paymentDays) ?? []).filter((day) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day),
  )
  const recentPayments = (Array.isArray(raw.recentPayments) ? raw.recentPayments : [])
    .filter(
      (item): item is { eventId: string; placeId: string; at: string } =>
        isObject(item) &&
        typeof item.eventId === 'string' &&
        typeof item.placeId === 'string' &&
        typeof item.at === 'string',
    )
    .map(({ eventId, placeId, at }) => ({ eventId, placeId, at }))
    .slice(-RECENT_PAYMENTS_LIMIT)
  return {
    smilePayments: payments,
    paymentDays: [...new Set(days)].sort(),
    demoStreakApplied: raw.demoStreakApplied === true,
    recentPayments,
  }
}

export function normalizeProgress(raw: unknown): AppProgress | null {
  if (!isObject(raw)) return null
  if (raw.version !== PROGRESS_VERSION) return null
  const processedEventIds = readStringArray(raw.processedEventIds)
  const coffee = normalizeCoffee(raw.coffee)
  if (!processedEventIds || !coffee) return null
  return {
    version: PROGRESS_VERSION,
    processedEventIds,
    coffee,
    quest: normalizeQuest(raw.quest),
    district: normalizeDistrict(raw.district),
    activity: normalizeActivity(raw.activity),
    badges: normalizeBadges(raw.badges),
  }
}
