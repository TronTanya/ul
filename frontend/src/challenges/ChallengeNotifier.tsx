import { useEffect } from 'react'
import { getBadgeById } from '@shared/data/catalog'
import { hasSeen, isBaselineDone, markSeenSilently, notify, type NotifyInput } from '../notifications/store'
import { useWeeklyChallenges } from './useWeeklyChallenges'

/**
 * Уведомления о челленджах недели: выполнен челлендж, получен значок.
 * Ключи стабильные, поэтому одно событие не придёт дважды. Ничего не рендерит.
 */
export function ChallengeNotifier() {
  const { weekKey, items, rewards } = useWeeklyChallenges()

  useEffect(() => {
    const events: NotifyInput[] = []
    for (const item of items) {
      if (!item.done) continue
      events.push({
        key: `challenge:${weekKey}:${item.id}`,
        kind: 'challenge',
        title: `Челлендж «${item.title}» выполнен!`,
        body: `+${item.rewardBonuses} бонусов. Загляните в «Награды».`,
      })
    }
    for (const earned of rewards.badges) {
      const badge = getBadgeById(earned.badgeId)
      if (!badge) continue
      events.push({
        key: `badge:${badge.id}`,
        kind: 'badge',
        title: `Значок «${badge.title}»`,
        body: 'Новый значок уже в «Наградах».',
      })
    }
    if (!isBaselineDone()) {
      markSeenSilently(events.map((e) => e.key))
      return
    }
    for (const event of events) {
      if (!hasSeen(event.key)) notify(event)
    }
  }, [weekKey, items, rewards.badges])

  return null
}
