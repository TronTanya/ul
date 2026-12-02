import { useEffect, useMemo, useState } from 'react'
import {
  challengeRewards,
  formatTimeLeft,
  getWeeklyChallenges,
  type ChallengeInputs,
  type ChallengeRewards,
  type WeekChallenges,
} from '@shared/state/challengeLogic'
import { useKidsLink } from '../kidsLink/KidsLinkProvider'
import { useAppState } from '../state/AppStateProvider'

export type WeeklyChallengesValue = WeekChallenges & {
  timeLeft: string
  rewards: ChallengeRewards
  /** Подключена ли «Улыбка Kids» (для подсказки в семейном челлендже). */
  kidsLinked: boolean
}

/** Текущее время, обновляется раз в минуту (для «Осталось …»). */
function useNow(stepMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), stepMs)
    return () => window.clearInterval(id)
  }, [stepMs])
  return now
}

/** Челленджи недели: оплаты из прогресса + совместные задания из «Улыбки Kids». */
export function useWeeklyChallenges(): WeeklyChallengesValue {
  const { progress } = useAppState()
  const { snapshot, status } = useKidsLink()
  const now = useNow()

  const inputs = useMemo<ChallengeInputs>(
    () => ({
      payments: progress.activity.recentPayments ?? [],
      familyDone: (snapshot?.quests ?? [])
        .filter((q) => q.status === 'done')
        .map((q) => ({ id: q.id, completedAt: q.completedAt })),
    }),
    [progress.activity.recentPayments, snapshot],
  )

  return useMemo(() => {
    const week = getWeeklyChallenges(inputs, now)
    return {
      ...week,
      timeLeft: formatTimeLeft(week.endsAt - now),
      rewards: challengeRewards(inputs),
      kidsLinked: status === 'linked',
    }
  }, [inputs, now, status])
}
