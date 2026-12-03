/**
 * Отправка метрик в общий backend «Улыбки Kids» для админ-панели.
 * Использует тот же анонимный device-токен, что и связка семьи.
 */
import { getKidsApiBase, isKidsLinkEnabled } from './api'

const DEVICE_KEY = 'ulybka-family-kids-device-v1'
const QUEUE_KEY = 'ulybka-family-analytics-queue-v1'
const SESSION_KEY = 'ulybka-family-analytics-session-v1'
const TIMEOUT_MS = 8000

type Device = { deviceId: string; token: string }

type AnalyticsEvent = {
  eventId: string
  app: 'adult'
  type: 'app_open' | 'smile_pay'
  placeId?: string | null
}

function readDevice(): Device | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEVICE_KEY) ?? 'null') as Partial<Device> | null
    return parsed && typeof parsed.token === 'string' && typeof parsed.deviceId === 'string'
      ? { deviceId: parsed.deviceId, token: parsed.token }
      : null
  } catch {
    return null
  }
}

function writeDevice(device: Device) {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(device))
  } catch {
    /* ignore */
  }
}

function readQueue(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? (JSON.parse(raw) as AnalyticsEvent[]) : []
  } catch {
    return []
  }
}

function writeQueue(items: AnalyticsEvent[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(-100)))
  } catch {
    /* ignore */
  }
}

async function rawFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = getKidsApiBase()
  if (!base) throw new Error('kids_api_disabled')
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    return await fetch(`${base}${path}`, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timer)
  }
}

let pendingDevice: Promise<Device> | null = null

async function ensureDevice(): Promise<Device> {
  const existing = readDevice()
  if (existing) return existing
  pendingDevice ??= (async () => {
    const res = await rawFetch('/v1/devices', { method: 'POST' })
    if (!res.ok) throw new Error(`device ${res.status}`)
    const device = (await res.json()) as Device
    writeDevice(device)
    return device
  })().finally(() => {
    pendingDevice = null
  })
  return pendingDevice
}

let flushing = false

export async function flushAdultAnalytics(): Promise<void> {
  if (!isKidsLinkEnabled() || flushing) return
  flushing = true
  try {
    let queue = readQueue()
    while (queue.length > 0) {
      const [next] = queue
      try {
        const { token } = await ensureDevice()
        const res = await rawFetch('/v1/analytics/events', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            app: next.app,
            type: next.type,
            eventId: next.eventId,
            placeId: next.placeId ?? null,
          }),
        })
        if (res.status === 401) {
          localStorage.removeItem(DEVICE_KEY)
          const retryToken = (await ensureDevice()).token
          const retry = await rawFetch('/v1/analytics/events', {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${retryToken}`,
            },
            body: JSON.stringify({
              app: next.app,
              type: next.type,
              eventId: next.eventId,
              placeId: next.placeId ?? null,
            }),
          })
          if (!retry.ok && retry.status >= 400 && retry.status < 500 && retry.status !== 429) {
            /* drop */
          } else if (!retry.ok) {
            break
          }
        } else if (!res.ok && res.status >= 400 && res.status < 500 && res.status !== 429) {
          /* drop bad event */
        } else if (!res.ok) {
          break
        }
      } catch {
        break
      }
      queue = readQueue().slice(1)
      writeQueue(queue)
    }
  } finally {
    flushing = false
  }
}

function enqueue(event: AnalyticsEvent) {
  if (!isKidsLinkEnabled()) return
  const queue = readQueue().filter((e) => e.eventId !== event.eventId)
  queue.push(event)
  writeQueue(queue)
  void flushAdultAnalytics()
}

/** Один вход на вкладку браузера / сессию WebView. */
export async function trackAdultAppOpen(): Promise<void> {
  if (!isKidsLinkEnabled()) return
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return
    sessionStorage.setItem(SESSION_KEY, '1')
  } catch {
    /* continue */
  }
  try {
    await ensureDevice()
  } catch {
    return
  }
  enqueue({
    eventId: `open-adult-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    app: 'adult',
    type: 'app_open',
  })
}

const SAFE_ID = /^[A-Za-z0-9_.:-]{1,180}$/
const SAFE_PLACE = /^[A-Za-z0-9_-]{1,100}$/

export function trackAdultSmilePay(input: {
  paymentId: string
  placeId?: string | null
}) {
  const paymentId = SAFE_ID.test(input.paymentId)
    ? input.paymentId
    : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const placeId =
    input.placeId && SAFE_PLACE.test(input.placeId) ? input.placeId : null
  enqueue({
    eventId: `adult-pay-${paymentId}`.slice(0, 200),
    app: 'adult',
    type: 'smile_pay',
    placeId,
  })
}
