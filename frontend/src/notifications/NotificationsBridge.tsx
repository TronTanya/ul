import { useEffect, useMemo } from 'react'
import { BADGES, COFFEE_PROGRAM, getPlaceById } from '@shared/data/catalog'
import { FAMILY_CHILDREN, formatRubFromKopecks } from '@shared/data/family'
import {
  SMILE_LEVELS,
  pluralDays,
  pluralPayments,
  yakutskDayKey,
} from '@shared/state/activityLogic'
import { useAppState } from '../state/AppStateProvider'
import { useFamilyPurchases } from '../state/FamilyPurchaseProvider'
import { STREAK_REMINDER_HOUR, scheduleStreakReminder } from './deliver'
import {
  hasSeen,
  isBaselineDone,
  markSeenSilently,
  notify,
  type NotifyInput,
} from './store'

/**
 * Превращает события приложения в уведомления:
 * купон готов, новый уровень, новый значок, покупка ребёнка, серия под угрозой.
 * Ничего не рендерит.
 */
export function NotificationsBridge() {
  const { progress, levelInfo, streakInfo } = useAppState()
  const { getPurchases } = useFamilyPurchases()
  const streakDays = streakInfo.current
  const paidToday = streakInfo.activeToday

  const events = useMemo<NotifyInput[]>(() => {
    const list: NotifyInput[] = []

    for (const coupon of progress.coffee.coupons) {
      if (coupon.status !== 'ready') continue
      const place = getPlaceById(COFFEE_PROGRAM.placeId)
      list.push({
        key: `coupon:${coupon.id}`,
        kind: 'coupon',
        title: 'Купон готов',
        body: `«${coupon.title}» в «${place?.title ?? 'Бодрый день'}». Покажите код на кассе: ${coupon.code}.`,
      })
    }

    for (const level of SMILE_LEVELS) {
      if (level.level < 2 || level.level > levelInfo.current.level) continue
      const next = SMILE_LEVELS.find((item) => item.level === level.level + 1)
      list.push({
        key: `level:${level.level}`,
        kind: 'level',
        title: `Новый уровень ${level.level} — «${level.title}»`,
        body: next
          ? `До уровня ${next.level} — ${pluralPayments(next.minPayments - level.minPayments)} улыбкой.`
          : 'Это максимальный уровень. Вы — легенда Якутска!',
      })
    }

    for (const earned of progress.badges) {
      const badge = BADGES.find((item) => item.id === earned.badgeId)
      if (!badge) continue
      list.push({
        key: `badge:${badge.id}`,
        kind: 'badge',
        title: `Значок «${badge.title}»`,
        body: 'Новый значок уже в «Наградах».',
      })
    }

    for (const child of FAMILY_CHILDREN) {
      for (const purchase of getPurchases(child.id)) {
        list.push({
          key: `purchase:${purchase.id}`,
          kind: 'family',
          title: `${child.name} ${child.name === 'Артём' ? 'оплатил' : 'оплатила'} улыбкой`,
          body: `«${purchase.placeTitle}» · ${formatRubFromKopecks(purchase.amountKopecks)}`,
        })
      }
    }

    return list
  }, [progress, levelInfo.current.level, getPurchases])

  // Новые события → уведомления. При первом запуске старые события
  // запоминаются молча, чтобы не засыпать пользователя прошлым.
  useEffect(() => {
    if (!isBaselineDone()) {
      markSeenSilently(events.map((event) => event.key))
      return
    }
    for (const event of events) {
      if (!hasSeen(event.key)) notify(event)
    }
  }, [events])

  // Напоминание о серии на телефоне (работает и при закрытом приложении).
  useEffect(() => {
    void scheduleStreakReminder({ streak: streakDays, paidToday })
  }, [streakDays, paidToday])

  // В браузере: пока приложение открыто, после 19:00 напоминаем о серии.
  useEffect(() => {
    const check = () => {
      if (streakDays <= 0 || paidToday) return
      if (new Date().getHours() < STREAK_REMINDER_HOUR) return
      notify({
        key: `streak-risk:${yakutskDayKey(Date.now())}`,
        kind: 'streak',
        title: 'Не прервите серию',
        body: `Ваша серия — ${pluralDays(streakDays)}. Оплатите улыбкой сегодня, чтобы её сохранить.`,
      })
    }
    check()
    const timer = window.setInterval(check, 60_000)
    return () => window.clearInterval(timer)
  }, [streakDays, paidToday])

  return null
}
