/**
 * Синхронизация прогресса с сервером.
 *
 * Сервер включается переменной VITE_API_URL (например, "/" или
 * "https://api.example.ru"). Без неё приложение работает как раньше —
 * только с локальным сохранением.
 *
 * Схема: действие сразу применяется локально (мгновенный отклик), команда
 * кладётся в очередь (outbox) и отправляется на сервер. Сервер — источник
 * истины: после ответа локальное состояние заменяется серверным. Без сети
 * очередь сохраняется и досылается позже; повторы безопасны, потому что
 * события идемпотентны по eventId.
 */
import { createId } from '@shared/state/ids'
import { normalizeProgress } from '../state/progressStorage'
import type { AppProgress } from '@shared/state/progressTypes'

const USER_KEY = 'ulybka-family-user-v1'
const OUTBOX_KEY = 'ulybka-family-outbox-v1'
const RETRY_MS = 15_000
const REQUEST_TIMEOUT_MS = 10_000

export type ServerCommand = {
  path:
    | '/api/coffee/payments'
    | '/api/coffee/redemptions'
    | '/api/coffee/demo-preset'
    | '/api/activity/demo-streak'
    | '/api/quest/start'
    | '/api/quest/visits'
    | '/api/quest/demo-visit'
    | '/api/progress/reset'
  body: Record<string, unknown>
}

export function getApiBase(): string | null {
  const raw = (import.meta.env?.VITE_API_URL ?? '').trim()
  if (!raw) return null
  return raw.replace(/\/+$/, '')
}

export function isServerEnabled(): boolean {
  return getApiBase() !== null
}

export function getUserId(): string {
  try {
    const existing = localStorage.getItem(USER_KEY)
    if (existing && /^[A-Za-z0-9_-]{8,80}$/.test(existing)) return existing
    const next = createId('user')
    localStorage.setItem(USER_KEY, next)
    return next
  } catch {
    return createId('user')
  }
}

function loadOutbox(): ServerCommand[] {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as ServerCommand[]) : []
  } catch {
    return []
  }
}

function saveOutbox(items: ServerCommand[]): void {
  try {
    if (items.length === 0) localStorage.removeItem(OUTBOX_KEY)
    else localStorage.setItem(OUTBOX_KEY, JSON.stringify(items))
  } catch {
    // хранилище недоступно — очередь живёт только в памяти
  }
}

class NetworkError extends Error {}

class RejectedError extends Error {}

type SyncOptions = {
  /** Серверное состояние, которое нужно показать пользователю. */
  onState: (state: AppProgress) => void
}

export type ServerSync = {
  start: () => void
  stop: () => void
  enqueue: (command: ServerCommand) => void
}

export function createServerSync(options: SyncOptions): ServerSync | null {
  const base = getApiBase()
  if (base === null) return null
  const userId = getUserId()
  let outbox = loadOutbox()
  let flushing = false
  let stopped = false
  let localVersion = 0
  let retryTimer: ReturnType<typeof setTimeout> | null = null

  async function request(method: 'GET' | 'POST', path: string, body?: unknown) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    let response: Response
    try {
      response = await fetch(`${base}${path}`, {
        method,
        headers: {
          'X-Ulybka-User': userId,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      })
    } catch {
      throw new NetworkError('Сервер недоступен')
    } finally {
      clearTimeout(timer)
    }
    if (response.status >= 500) throw new NetworkError(`HTTP ${response.status}`)
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) throw new RejectedError(`HTTP ${response.status}`)
    return payload
  }

  function readState(payload: unknown): AppProgress | null {
    if (typeof payload !== 'object' || payload === null) return null
    return normalizeProgress((payload as { state?: unknown }).state)
  }

  function scheduleRetry() {
    if (stopped || retryTimer) return
    retryTimer = setTimeout(() => {
      retryTimer = null
      void flush()
    }, RETRY_MS)
  }

  async function pull() {
    const versionAtStart = localVersion
    try {
      const state = readState(await request('GET', '/api/progress'))
      // Не затираем действия, сделанные пока шёл запрос.
      if (state && !stopped && outbox.length === 0 && localVersion === versionAtStart) {
        options.onState(state)
      }
    } catch {
      scheduleRetry()
    }
  }

  async function flush() {
    if (flushing || stopped) return
    flushing = true
    let rejected = false
    try {
      while (outbox.length > 0 && !stopped) {
        const command = outbox[0]
        try {
          const payload = await request('POST', command.path, command.body)
          outbox = outbox.slice(1)
          saveOutbox(outbox)
          const state = readState(payload)
          if (state && outbox.length === 0) options.onState(state)
        } catch (error) {
          if (error instanceof RejectedError) {
            // Сервер отверг команду — убираем её и сверяемся с сервером.
            outbox = outbox.slice(1)
            saveOutbox(outbox)
            rejected = true
            continue
          }
          scheduleRetry()
          return
        }
      }
    } finally {
      flushing = false
    }
    if (rejected) await pull()
  }

  const onOnline = () => void flush().then(() => (outbox.length === 0 ? pull() : undefined))
  const onVisible = () => {
    if (document.visibilityState === 'visible') onOnline()
  }

  return {
    start() {
      stopped = false
      window.addEventListener('online', onOnline)
      document.addEventListener('visibilitychange', onVisible)
      void flush().then(() => (outbox.length === 0 ? pull() : undefined))
    },
    stop() {
      stopped = true
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      if (retryTimer) clearTimeout(retryTimer)
      retryTimer = null
    },
    enqueue(command) {
      localVersion += 1
      outbox = [...outbox, command]
      saveOutbox(outbox)
      void flush()
    },
  }
}
