/**
 * Геймификация оплаты улыбкой: уровни и серии дней (стрики).
 *
 * Засчитывается любая одобренная оплата улыбкой у партнёра (не только кофе).
 * Повтор события, отказ и отмена не засчитываются — дедупликация общая
 * с остальными событиями через processedEventIds.
 *
 * Дни считаются по времени Якутска (UTC+9), чтобы клиент и сервер
 * в любом часовом поясе давали одинаковый результат.
 */
import { BADGE_WEEK_STREAK_ID } from '../data/catalog'
import type { ActivityProgress, AppProgress, EarnedBadge } from './progressTypes'

const YAKUTSK_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Серия дней, за которую выдаётся значок «Неделя улыбок». */
export const STREAK_BADGE_DAYS = 7

export type SmileLevel = {
  level: number
  title: string
  /** Сколько оплат улыбкой нужно для уровня. */
  minPayments: number
}

export const SMILE_LEVELS: readonly SmileLevel[] = [
  { level: 1, title: 'Новичок', minPayments: 0 },
  { level: 2, title: 'Улыбчивый', minPayments: 3 },
  { level: 3, title: 'Постоянный гость', minPayments: 7 },
  { level: 4, title: 'Знаток улыбки', minPayments: 12 },
  { level: 5, title: 'Мастер улыбки', minPayments: 20 },
  { level: 6, title: 'Легенда Якутска', minPayments: 30 },
] as const

export function createInitialActivity(): ActivityProgress {
  return {
    smilePayments: 0,
    paymentDays: [],
    demoStreakApplied: false,
    recentPayments: [],
  }
}

/** Сколько последних оплат хранить для челленджей (хватает на несколько недель). */
export const RECENT_PAYMENTS_LIMIT = 80

/** Календарный день оплаты в Якутске: «2026-12-02». */
export function yakutskDayKey(at: string | number | Date): string {
  const ms = typeof at === 'number' ? at : new Date(at).getTime()
  return new Date(ms + YAKUTSK_OFFSET_MS).toISOString().slice(0, 10)
}

function shiftDay(dayKey: string, days: number): string {
  return new Date(Date.parse(`${dayKey}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** Длина серии подряд идущих дней, заканчивающейся днём `endDay`. */
function runEndingAt(days: ReadonlySet<string>, endDay: string): number {
  let count = 0
  let cursor = endDay
  while (days.has(cursor)) {
    count += 1
    cursor = shiftDay(cursor, -1)
  }
  return count
}

export type StreakInfo = {
  /** Текущая серия: жива, если оплата была сегодня или вчера. */
  current: number
  /** Сегодня уже была оплата — серия продлена. */
  activeToday: boolean
  /** Лучшая серия за всё время. */
  best: number
  /** Последние 7 дней (от старого к сегодня): была ли оплата. */
  week: { day: string; paid: boolean; isToday: boolean }[]
}

export function getStreakInfo(
  state: AppProgress,
  now: string | number | Date = Date.now(),
): StreakInfo {
  const days = new Set(state.activity.paymentDays)
  const today = yakutskDayKey(now)
  const yesterday = shiftDay(today, -1)
  const activeToday = days.has(today)
  const current = activeToday
    ? runEndingAt(days, today)
    : days.has(yesterday)
      ? runEndingAt(days, yesterday)
      : 0

  let best = 0
  for (const day of days) {
    if (days.has(shiftDay(day, 1))) continue
    best = Math.max(best, runEndingAt(days, day))
  }

  const week = Array.from({ length: 7 }, (_, index) => {
    const day = shiftDay(today, index - 6)
    return { day, paid: days.has(day), isToday: day === today }
  })

  return { current, activeToday, best, week }
}

export type LevelInfo = {
  current: SmileLevel
  next: SmileLevel | null
  payments: number
  /** Сколько оплат осталось до следующего уровня (0 на максимуме). */
  remaining: number
  /** Доля пути до следующего уровня, 0…1. */
  ratio: number
}

export function getLevelForPayments(payments: number): SmileLevel {
  let found = SMILE_LEVELS[0]
  for (const level of SMILE_LEVELS) {
    if (payments >= level.minPayments) found = level
  }
  return found
}

export function getLevelInfo(state: AppProgress): LevelInfo {
  const payments = state.activity.smilePayments
  const current = getLevelForPayments(payments)
  const next = SMILE_LEVELS.find((level) => level.level === current.level + 1) ?? null
  if (!next) return { current, next, payments, remaining: 0, ratio: 1 }
  const span = next.minPayments - current.minPayments
  const done = payments - current.minPayments
  return {
    current,
    next,
    payments,
    remaining: next.minPayments - payments,
    ratio: Math.max(0, Math.min(1, done / span)),
  }
}

/** «1 оплата», «2 оплаты», «5 оплат». */
export function pluralPayments(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} оплата`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} оплаты`
  return `${count} оплат`
}

/** «1 день», «3 дня», «7 дней». */
export function pluralDays(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} день`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} дня`
  return `${count} дней`
}

export type SmilePaymentCredit = {
  levelUp: SmileLevel | null
  streak: number
  streakBadgeUnlocked: boolean
}

/**
 * Засчитывает одобренную оплату улыбкой в уровень и серию.
 * Вызывается внутри applyCoffeePayment после проверки дубликата и отказа.
 */
export function creditSmilePayment(
  state: AppProgress,
  eventId: string,
  at: string,
  placeId?: string,
): SmilePaymentCredit {
  const before = getLevelForPayments(state.activity.smilePayments)
  state.activity.smilePayments += 1
  if (placeId) {
    state.activity.recentPayments = [
      ...(state.activity.recentPayments ?? []),
      { eventId, placeId, at },
    ].slice(-RECENT_PAYMENTS_LIMIT)
  }
  const day = yakutskDayKey(at)
  if (!state.activity.paymentDays.includes(day)) {
    state.activity.paymentDays = [...state.activity.paymentDays, day].sort()
  }
  const after = getLevelForPayments(state.activity.smilePayments)
  const streak = runEndingAt(new Set(state.activity.paymentDays), day)

  let streakBadgeUnlocked = false
  if (
    streak >= STREAK_BADGE_DAYS &&
    !state.badges.some((badge) => badge.badgeId === BADGE_WEEK_STREAK_ID)
  ) {
    const badge: EarnedBadge = {
      badgeId: BADGE_WEEK_STREAK_ID,
      earnedAt: at,
      questId: null,
      eventId,
    }
    state.badges = [badge, ...state.badges]
    streakBadgeUnlocked = true
  }

  return {
    levelUp: after.level > before.level ? after : null,
    streak,
    streakBadgeUnlocked,
  }
}

/** Короткая приписка к сообщению об оплате. */
export function formatSmileCreditNote(credit: SmilePaymentCredit): string {
  const parts: string[] = []
  if (credit.levelUp) {
    parts.push(`Новый уровень ${credit.levelUp.level} — «${credit.levelUp.title}»!`)
  }
  if (credit.streakBadgeUnlocked) {
    parts.push(`Серия ${pluralDays(credit.streak)} — значок «Неделя улыбок» получен.`)
  } else if (credit.streak >= 2) {
    parts.push(`Серия: ${pluralDays(credit.streak)}.`)
  }
  return parts.length ? ` ${parts.join(' ')}` : ''
}

export type DemoStreakResult = {
  state: AppProgress
  changed: boolean
  message: string
}

/**
 * Демо для показа: оплаты улыбкой в каждый из 6 предыдущих дней.
 * Следующая оплата сегодня даёт серию 7 дней и значок «Неделя улыбок».
 */
export function applyDemoStreak(
  input: AppProgress,
  now: string | number | Date = Date.now(),
): DemoStreakResult {
  const state = structuredClone(input)
  if (state.activity.demoStreakApplied) {
    return { state, changed: false, message: 'Оплаты за 6 предыдущих дней уже добавлены.' }
  }
  const today = yakutskDayKey(now)
  const days = new Set(state.activity.paymentDays)
  let added = 0
  for (let offset = 6; offset >= 1; offset -= 1) {
    const day = shiftDay(today, -offset)
    if (!days.has(day)) {
      days.add(day)
      added += 1
    }
  }
  state.activity.paymentDays = [...days].sort()
  state.activity.smilePayments += added
  state.activity.demoStreakApplied = true
  return {
    state,
    changed: true,
    message:
      'Добавлены оплаты улыбкой за 6 предыдущих дней. Оплатите сегодня — серия 7 дней откроет значок «Неделя улыбок».',
  }
}
