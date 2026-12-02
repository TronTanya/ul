/**
 * Лента уведомлений «Улыбки»: хранится на устройстве (localStorage),
 * без серверов и платных push-сервисов.
 *
 * У каждого уведомления есть стабильный ключ (например `badge:badge-first-sip`):
 * одно и то же событие не попадёт в ленту дважды, даже после синхронизации
 * с сервером или перезагрузки.
 */
import { deliverSystemNotification } from './deliver'

const STORAGE_KEY = 'ulybka-family-notifications-v1'
const MAX_ITEMS = 50

export type AppNotificationKind =
  | 'coupon'
  | 'level'
  | 'badge'
  | 'family'
  | 'streak'
  | 'challenge'
  | 'system'

export type AppNotification = {
  id: string
  key: string
  kind: AppNotificationKind
  title: string
  body: string
  at: string
  read: boolean
}

type NotificationState = {
  items: AppNotification[]
  /** Ключи событий, о которых уже сообщили (или которые были до подключения ленты). */
  seenKeys: string[]
  /** Первый запуск ленты уже прошёл — старые события не превращаются в уведомления. */
  baselineDone: boolean
}

function load(): NotificationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationState>
      return {
        items: Array.isArray(parsed.items) ? parsed.items : [],
        seenKeys: Array.isArray(parsed.seenKeys) ? parsed.seenKeys : [],
        baselineDone: parsed.baselineDone === true,
      }
    }
  } catch {
    // повреждённые данные — начинаем с чистой ленты
  }
  return { items: [], seenKeys: [], baselineDone: false }
}

let state: NotificationState = load()
const listeners = new Set<() => void>()

function commit(next: NotificationState) {
  state = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // хранилище недоступно — лента живёт только в памяти
  }
  for (const listener of listeners) listener()
}

export function subscribeNotifications(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getNotifications(): readonly AppNotification[] {
  return state.items
}

export function getUnreadCount(): number {
  return state.items.filter((item) => !item.read).length
}

export function isBaselineDone(): boolean {
  return state.baselineDone
}

export function hasSeen(key: string): boolean {
  return state.seenKeys.includes(key)
}

/** Запоминает уже существующие события без уведомлений (первый запуск). */
export function markSeenSilently(keys: readonly string[]): void {
  const fresh = keys.filter((key) => !state.seenKeys.includes(key))
  if (fresh.length === 0 && state.baselineDone) return
  commit({
    ...state,
    seenKeys: [...state.seenKeys, ...fresh].slice(-500),
    baselineDone: true,
  })
}

export type NotifyInput = {
  key: string
  kind: AppNotificationKind
  title: string
  body: string
  /** Показать и системное уведомление (браузер / телефон). По умолчанию да. */
  system?: boolean
}

/** Добавляет уведомление, если событие с таким ключом ещё не было. */
export function notify(input: NotifyInput): boolean {
  if (state.seenKeys.includes(input.key)) return false
  const item: AppNotification = {
    id: `${input.key}:${Date.now().toString(36)}`,
    key: input.key,
    kind: input.kind,
    title: input.title,
    body: input.body,
    at: new Date().toISOString(),
    read: false,
  }
  commit({
    ...state,
    items: [item, ...state.items].slice(0, MAX_ITEMS),
    seenKeys: [...state.seenKeys, input.key].slice(-500),
  })
  if (input.system !== false) {
    void deliverSystemNotification(item.title, item.body)
  }
  return true
}

export function markAllRead(): void {
  if (state.items.every((item) => item.read)) return
  commit({
    ...state,
    items: state.items.map((item) => ({ ...item, read: true })),
  })
}

export function clearNotifications(): void {
  commit({ ...state, items: [] })
}
