/**
 * Челленджи недели взрослой «Улыбки».
 *
 * Всё считается из уже сохранённых событий, отдельного хранилища нет:
 *  • одобренные оплаты улыбкой — `activity.recentPayments`;
 *  • выполненные совместные задания с ребёнком — сервер «Улыбки Kids».
 * Неделя — с понедельника 00:00 до воскресенья 23:59 по Якутску.
 * Челлендж засчитывается в момент, когда достигнута цель, и остаётся
 * выполненным; награды выдаются один раз за каждую неделю.
 */
import {
  BADGE_CHALLENGER_ID,
  BADGE_FAMILY_WEEK_ID,
} from '../data/catalog'
import type { EarnedBadge, SmilePaymentRecord } from './progressTypes'

const YAKUTSK_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000
const WEEK_MS = 7 * DAY_MS

export type ChallengeId = 'partners-3' | 'family-2' | 'smile-days-3'

export type ChallengeIcon = 'shopping' | 'family' | 'clock'

export type ChallengeDefinition = {
  id: ChallengeId
  title: string
  description: string
  /** Подпись единицы прогресса: «партнёра», «задания», «дня». */
  unit: (count: number) => string
  target: number
  rewardBonuses: number
  /** Значок за первое выполнение (необязательно). */
  badgeId?: string
  icon: ChallengeIcon
}

function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export const WEEKLY_CHALLENGES: readonly ChallengeDefinition[] = [
  {
    id: 'partners-3',
    title: 'Три партнёра',
    description: 'Оплатите улыбкой у 3 разных партнёров за неделю.',
    unit: (n) => plural(n, 'партнёр', 'партнёра', 'партнёров'),
    target: 3,
    rewardBonuses: 150,
    icon: 'shopping',
  },
  {
    id: 'family-2',
    title: 'Неделя вместе',
    description: 'Выполните 2 совместных задания с ребёнком в «Улыбке Kids».',
    unit: (n) => plural(n, 'задание', 'задания', 'заданий'),
    target: 2,
    rewardBonuses: 200,
    badgeId: BADGE_FAMILY_WEEK_ID,
    icon: 'family',
  },
  {
    id: 'smile-days-3',
    title: 'Три улыбчивых дня',
    description: 'Платите улыбкой в 3 разных дня этой недели.',
    unit: (n) => plural(n, 'день', 'дня', 'дней'),
    target: 3,
    rewardBonuses: 100,
    icon: 'clock',
  },
] as const

/** Выполненное совместное задание (из «Улыбки Kids»). */
export type FamilyTaskDone = { id: string; completedAt: number | null }

export type ChallengeInputs = {
  payments: readonly SmilePaymentRecord[]
  familyDone: readonly FamilyTaskDone[]
}

export type ChallengeView = ChallengeDefinition & {
  current: number
  done: boolean
  /** Когда цель достигнута (ISO) или null. */
  completedAt: string | null
}

export type WeekChallenges = {
  /** Понедельник недели по Якутску: «2026-11-30». */
  weekKey: string
  /** Конец недели (мс, UTC): понедельник следующей недели 00:00 по Якутску. */
  endsAt: number
  items: ChallengeView[]
  doneCount: number
  /** Все челленджи недели выполнены. */
  allDone: boolean
}

function toMs(at: string | number): number {
  return typeof at === 'number' ? at : Date.parse(at)
}

/** Понедельник недели (по Якутску), в которую попадает момент `at`. */
export function weekKeyOf(at: string | number | Date): string {
  const ms = at instanceof Date ? at.getTime() : toMs(at)
  const local = new Date(ms + YAKUTSK_OFFSET_MS)
  const weekday = (local.getUTCDay() + 6) % 7 // 0 = понедельник
  const monday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - weekday * DAY_MS)
  return monday.toISOString().slice(0, 10)
}

/** Начало недели в мс (UTC). */
export function weekStartMs(weekKey: string): number {
  return Date.parse(`${weekKey}T00:00:00Z`) - YAKUTSK_OFFSET_MS
}

function inWeek(at: number, weekKey: string): boolean {
  const start = weekStartMs(weekKey)
  return at >= start && at < start + WEEK_MS
}

function dayKey(ms: number): string {
  return new Date(ms + YAKUTSK_OFFSET_MS).toISOString().slice(0, 10)
}

/**
 * Идём по событиям недели по времени и отмечаем момент,
 * когда число уникальных ключей дошло до цели.
 */
function progressBy<T>(
  events: readonly T[],
  timeOf: (event: T) => number,
  keyOf: (event: T) => string,
  target: number,
): { current: number; completedAt: number | null } {
  const sorted = [...events].sort((a, b) => timeOf(a) - timeOf(b))
  const keys = new Set<string>()
  let completedAt: number | null = null
  for (const event of sorted) {
    keys.add(keyOf(event))
    if (completedAt === null && keys.size >= target) completedAt = timeOf(event)
  }
  return { current: keys.size, completedAt }
}

export function evaluateWeek(inputs: ChallengeInputs, weekKey: string): WeekChallenges {
  const payments = inputs.payments.filter((p) => inWeek(toMs(p.at), weekKey))
  const family = inputs.familyDone.filter(
    (q): q is { id: string; completedAt: number } =>
      q.completedAt !== null && inWeek(q.completedAt, weekKey),
  )

  const items = WEEKLY_CHALLENGES.map((def): ChallengeView => {
    let result: { current: number; completedAt: number | null }
    if (def.id === 'partners-3') {
      result = progressBy(payments, (p) => toMs(p.at), (p) => p.placeId, def.target)
    } else if (def.id === 'family-2') {
      result = progressBy(family, (q) => q.completedAt, (q) => q.id, def.target)
    } else {
      result = progressBy(payments, (p) => toMs(p.at), (p) => dayKey(toMs(p.at)), def.target)
    }
    return {
      ...def,
      current: Math.min(result.current, def.target),
      done: result.completedAt !== null,
      completedAt: result.completedAt === null ? null : new Date(result.completedAt).toISOString(),
    }
  })

  const doneCount = items.filter((item) => item.done).length
  return {
    weekKey,
    endsAt: weekStartMs(weekKey) + WEEK_MS,
    items,
    doneCount,
    allDone: doneCount === items.length,
  }
}

export function getWeeklyChallenges(inputs: ChallengeInputs, now: number = Date.now()): WeekChallenges {
  return evaluateWeek(inputs, weekKeyOf(now))
}

/** Все недели, в которых были события (по возрастанию). */
function weeksWithEvents(inputs: ChallengeInputs): string[] {
  const keys = new Set<string>()
  for (const p of inputs.payments) keys.add(weekKeyOf(p.at))
  for (const q of inputs.familyDone) if (q.completedAt !== null) keys.add(weekKeyOf(q.completedAt))
  return [...keys].sort()
}

export type ChallengeCompletion = {
  weekKey: string
  challengeId: ChallengeId
  title: string
  rewardBonuses: number
  completedAt: string
}

/** История всех выполненных челленджей (по времени выполнения). */
export function challengeHistory(inputs: ChallengeInputs): ChallengeCompletion[] {
  const list: ChallengeCompletion[] = []
  for (const weekKey of weeksWithEvents(inputs)) {
    for (const item of evaluateWeek(inputs, weekKey).items) {
      if (!item.completedAt) continue
      list.push({
        weekKey,
        challengeId: item.id,
        title: item.title,
        rewardBonuses: item.rewardBonuses,
        completedAt: item.completedAt,
      })
    }
  }
  return list.sort((a, b) => a.completedAt.localeCompare(b.completedAt))
}

export type ChallengeRewards = {
  totalBonuses: number
  completedCount: number
  badges: EarnedBadge[]
}

/** Бонусы и значки за челленджи. Каждый значок выдаётся один раз. */
export function challengeRewards(inputs: ChallengeInputs): ChallengeRewards {
  const history = challengeHistory(inputs)
  const badges = new Map<string, EarnedBadge>()
  const give = (badgeId: string, at: string, eventId: string) => {
    if (!badges.has(badgeId)) badges.set(badgeId, { badgeId, earnedAt: at, questId: null, eventId })
  }
  for (const done of history) {
    const def = WEEKLY_CHALLENGES.find((item) => item.id === done.challengeId)
    if (def?.badgeId) give(def.badgeId, done.completedAt, `challenge:${done.weekKey}:${done.challengeId}`)
  }
  // «Челленджер недели» — все челленджи за одну неделю.
  for (const weekKey of weeksWithEvents(inputs)) {
    const week = evaluateWeek(inputs, weekKey)
    if (!week.allDone) continue
    const last = week.items
      .map((item) => item.completedAt ?? '')
      .sort()
      .at(-1)
    if (last) give(BADGE_CHALLENGER_ID, last, `challenge:${weekKey}:all`)
  }
  return {
    totalBonuses: history.reduce((sum, item) => sum + item.rewardBonuses, 0),
    completedCount: history.length,
    badges: [...badges.values()],
  }
}

/** «Осталось 3 дня», «Осталось 5 ч», «Осталось 20 мин». */
export function formatTimeLeft(ms: number): string {
  if (ms <= 0) return 'Неделя закончилась'
  const days = Math.floor(ms / DAY_MS)
  if (days >= 1) return `Осталось ${days} ${plural(days, 'день', 'дня', 'дней')}`
  const hours = Math.floor(ms / 3_600_000)
  if (hours >= 1) return `Осталось ${hours} ч`
  return `Осталось ${Math.max(1, Math.floor(ms / 60_000))} мин`
}
