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
  BADGE_FAMILY_TEAM_ID,
  getBadgeById,
  SHARED_QUEST_BADGE,
} from '@shared/data/catalog'
import type { EarnedBadge } from '@shared/state/progressTypes'
import { hasSeen, markSeenSilently, notify, type NotifyInput } from '../notifications/store'
import { useAuth } from '../state/AuthProvider'
import {
  cancelQuest,
  createFamily,
  createQuest,
  fetchFamily,
  fetchTemplates,
  isKidsLinkEnabled,
  kidsErrorText,
  leaveFamily,
  markQuestDone,
  sberLinkFamily,
  type FamilySnapshot,
  type QuestTemplate,
} from './api'

const POLL_MS = 5000
/** Взрослый сам отключил семью — не подключаем снова автоматически. */
/** Семья из (имитированного) Сбер ID на сервере «Улыбки Kids». */
export const SBER_FAMILY_ID = 'fam-sber-demo'
const SBER_OPT_OUT_KEY = 'ulybka-kids-sber-optout-v1'

function sberOptedOut(): boolean {
  try {
    return localStorage.getItem(SBER_OPT_OUT_KEY) === 'true'
  } catch {
    return false
  }
}

function setSberOptOut(value: boolean) {
  try {
    if (value) localStorage.setItem(SBER_OPT_OUT_KEY, 'true')
    else localStorage.removeItem(SBER_OPT_OUT_KEY)
  } catch {
    /* ignore */
  }
}

export type KidsLinkStatus = 'off' | 'loading' | 'none' | 'linked'

type KidsLinkValue = {
  status: KidsLinkStatus
  snapshot: FamilySnapshot | null
  templates: QuestTemplate[]
  busy: boolean
  error: string
  offline: boolean
  create: (name: string) => Promise<boolean>
  /** Подключить семью из Сбер ID (без кода). */
  linkSber: () => Promise<boolean>
  startQuest: (templateId: string) => Promise<boolean>
  confirmPart: (questId: string) => Promise<void>
  cancel: (questId: string) => Promise<void>
  leave: () => Promise<void>
  loadTemplates: () => void
  /** Значки взрослого за выполненные совместные задания. */
  earnedBadges: EarnedBadge[]
  /** Сколько квестов ждут подтверждения взрослого. */
  waitingForMe: number
}

const KidsLinkContext = createContext<KidsLinkValue | null>(null)

export function useKidsLink(): KidsLinkValue {
  const ctx = useContext(KidsLinkContext)
  if (!ctx) throw new Error('useKidsLink outside KidsLinkProvider')
  return ctx
}

/** Значки взрослого за выполненные совместные задания (по одному на вид). */
export function sharedQuestBadges(snapshot: FamilySnapshot | null): EarnedBadge[] {
  if (!snapshot) return []
  const done = snapshot.quests
    .filter((q) => q.status === 'done')
    .sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0))
  const badges = new Map<string, EarnedBadge>()
  const add = (badgeId: string, questId: string, at: number | null) => {
    if (badges.has(badgeId)) return
    badges.set(badgeId, {
      badgeId,
      earnedAt: new Date(at ?? Date.now()).toISOString(),
      questId: null,
      eventId: `kids-quest:${questId}`,
    })
  }
  for (const q of done) {
    add(BADGE_FAMILY_TEAM_ID, q.id, q.completedAt)
    const badgeId = SHARED_QUEST_BADGE[q.templateId]
    if (badgeId) add(badgeId, q.id, q.completedAt)
  }
  return [...badges.values()]
}

/** Ключи событий семьи для ленты уведомлений (стабильные, без повторов). */
function familyEvents(snapshot: FamilySnapshot) {
  const events: (Omit<NotifyInput, 'kind'> & { kind?: NotifyInput['kind'] })[] = []
  for (const m of snapshot.members) {
    if (m.role === 'child') {
      events.push({
        key: `kids:joined:${m.id}`,
        title: `${m.name} теперь в семье`,
        body: 'Теперь можно проходить семейные квесты вместе.',
      })
    }
  }
  for (const q of snapshot.quests) {
    if (q.createdByRole === 'child') {
      events.push({
        key: `kids:proposed:${q.id}`,
        title: 'Ребёнок предлагает квест',
        body: `${q.emoji} «${q.title}» — загляните в раздел «Семья».`,
      })
    }
    if (q.child.doneAt) {
      events.push({
        key: `kids:child-done:${q.id}`,
        title: `${q.child.by ?? 'Ребёнок'}: своя часть готова`,
        body: q.parent.doneAt
          ? `${q.emoji} «${q.title}»`
          : `${q.emoji} «${q.title}»: осталось подтвердить вам.`,
      })
    }
    if (q.status === 'done') {
      events.push({
        key: `kids:done:${q.id}`,
        title: 'Семейный квест выполнен!',
        body: `${q.emoji} «${q.title}» — ребёнку начислено +${q.rewardBonuses} бонусов.`,
      })
    }
  }
  for (const earned of sharedQuestBadges(snapshot)) {
    const badge = getBadgeById(earned.badgeId)
    if (!badge) continue
    events.push({
      key: `badge:${badge.id}`,
      kind: 'badge',
      title: `Значок «${badge.title}»`,
      body: 'Новый значок уже в «Наградах».',
    })
  }
  return events
}

export function KidsLinkProvider({ children }: { children: ReactNode }) {
  const enabled = isKidsLinkEnabled()
  const [status, setStatus] = useState<KidsLinkStatus>(enabled ? 'loading' : 'off')
  const [snapshot, setSnapshot] = useState<FamilySnapshot | null>(null)
  const [templates, setTemplates] = useState<QuestTemplate[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const firstSnapshot = useRef(true)
  const { isAuthenticated, profile } = useAuth()
  const sberTried = useRef(false)

  const apply = useCallback((next: FamilySnapshot | null) => {
    setSnapshot(next)
    setStatus(next ? 'linked' : 'none')
    setOffline(false)
    if (!next) return
    const events = familyEvents(next)
    if (firstSnapshot.current) {
      // То, что случилось до открытия приложения, не превращаем в push,
      // но показываем в ленте, если об этом ещё не сообщали.
      firstSnapshot.current = false
      const fresh = events.filter((e) => !hasSeen(e.key))
      for (const e of fresh) notify({ kind: 'family', ...e, system: false })
      markSeenSilently(events.map((e) => e.key))
      return
    }
    for (const e of events) notify({ kind: 'family', ...e })
  }, [])

  const refresh = useCallback(async () => {
    if (!enabled) return
    try {
      apply(await fetchFamily())
    } catch {
      setOffline(true)
      setStatus((s) => (s === 'loading' ? 'none' : s))
    }
  }, [enabled, apply])

  useEffect(() => {
    if (!enabled) return
    void refresh()
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, POLL_MS)
    return () => window.clearInterval(id)
  }, [enabled, refresh])

  // Вход через Сбер ID (имитация): семья из Сбера сразу связана с «Улыбкой Kids».
  useEffect(() => {
    if (!enabled || !isAuthenticated || offline) return
    const inSberFamily = status === 'linked' && snapshot?.family.id === SBER_FAMILY_ID
    if (status === 'loading' || inSberFamily) return
    if (sberTried.current || sberOptedOut()) return
    sberTried.current = true
    sberLinkFamily(profile?.shortName ?? 'Взрослый').then(apply, () => setOffline(true))
  }, [enabled, isAuthenticated, status, snapshot, offline, profile?.shortName, apply])

  const run = useCallback(
    async (task: () => Promise<FamilySnapshot>, fallback: string) => {
      setBusy(true)
      setError('')
      try {
        apply(await task())
        return true
      } catch (e) {
        setError(kidsErrorText(e, fallback))
        return false
      } finally {
        setBusy(false)
      }
    },
    [apply],
  )

  const loadTemplates = useCallback(() => {
    if (templates.length > 0 || !enabled) return
    fetchTemplates().then(setTemplates, () => undefined)
  }, [templates.length, enabled])

  const value = useMemo<KidsLinkValue>(
    () => ({
      status,
      snapshot,
      templates,
      busy,
      error,
      offline,
      create: (name) => {
        setSberOptOut(false)
        return run(() => createFamily(name), 'Не удалось создать семью')
      },
      linkSber: () => {
        setSberOptOut(false)
        return run(() => sberLinkFamily(profile?.shortName ?? 'Взрослый'), 'Не удалось подключить семью')
      },
      startQuest: (id) => run(() => createQuest(id), 'Не удалось начать квест'),
      confirmPart: async (id) => {
        await run(() => markQuestDone(id), 'Не удалось подтвердить')
      },
      cancel: async (id) => {
        await run(() => cancelQuest(id), 'Не удалось отменить квест')
      },
      leave: async () => {
        setBusy(true)
        try {
          await leaveFamily()
          setSberOptOut(true)
          apply(null)
        } catch (e) {
          setError(kidsErrorText(e, 'Не удалось отключить'))
        } finally {
          setBusy(false)
        }
      },
      loadTemplates,
      earnedBadges: sharedQuestBadges(snapshot),
      waitingForMe:
        snapshot?.quests.filter((q) => q.status === 'active' && !q.parent.doneAt).length ?? 0,
    }),
    [status, snapshot, templates, busy, error, offline, run, apply, loadTemplates, profile?.shortName],
  )

  return <KidsLinkContext.Provider value={value}>{children}</KidsLinkContext.Provider>
}
