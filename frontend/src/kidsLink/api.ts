/**
 * Связка с «Улыбкой Kids»: семья и общие квесты.
 * Сервер семьи — backend детского приложения (ulkids/backend, /api/v1/family).
 * Адрес задаётся VITE_KIDS_API_URL; в режиме разработки по умолчанию
 * http://localhost:8080/api. Устройство регистрируется анонимно.
 */

const DEVICE_KEY = 'ulybka-family-kids-device-v1'
const TIMEOUT_MS = 8000

export type FamilyRole = 'parent' | 'child'

export type FamilyMember = {
  id: string
  role: FamilyRole
  name: string
  joinedAt: number
  me: boolean
}

export type QuestPart = { doneAt: number | null; by: string | null }

export type FamilyQuest = {
  id: string
  templateId: string
  emoji: string
  title: string
  description: string
  childTask: string
  parentTask: string
  rewardBonuses: number
  status: 'active' | 'done'
  createdByRole: FamilyRole
  child: QuestPart
  parent: QuestPart
  createdAt: number
  completedAt: number | null
}

export type QuestTemplate = Omit<
  FamilyQuest,
  'status' | 'createdByRole' | 'child' | 'parent' | 'createdAt' | 'completedAt' | 'templateId'
>

export type FamilySnapshot = {
  family: { id: string; code: string; createdAt: number }
  me: { role: FamilyRole; name: string }
  members: FamilyMember[]
  quests: FamilyQuest[]
  serverTime: number
}

export class KidsApiError extends Error {
  readonly status: number
  readonly body: unknown
  constructor(status: number, body: unknown) {
    super(`Kids API ${status}`)
    this.status = status
    this.body = body
  }
}

export function getKidsApiBase(): string | null {
  const raw = (import.meta.env.VITE_KIDS_API_URL ?? '').trim()
  if (raw) return raw.replace(/\/+$/, '')
  return import.meta.env.DEV ? 'http://localhost:8080/api' : null
}

export function isKidsLinkEnabled(): boolean {
  return getKidsApiBase() !== null
}

type Device = { deviceId: string; token: string }
let pendingDevice: Promise<Device> | null = null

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

async function rawFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = getKidsApiBase()
  if (!base) throw new KidsApiError(0, null)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    return await fetch(`${base}${path}`, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timer)
  }
}

async function ensureDevice(): Promise<Device> {
  const existing = readDevice()
  if (existing) return existing
  pendingDevice ??= (async () => {
    const res = await rawFetch('/v1/devices', { method: 'POST' })
    if (!res.ok) throw new KidsApiError(res.status, null)
    const device = (await res.json()) as Device
    try {
      localStorage.setItem(DEVICE_KEY, JSON.stringify(device))
    } catch {
      /* только в памяти */
    }
    return device
  })().finally(() => {
    pendingDevice = null
  })
  return pendingDevice
}

async function request<T>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const send = async () => {
    const headers: Record<string, string> = {}
    if (init.body !== undefined) headers['content-type'] = 'application/json'
    if (init.auth !== false) headers.authorization = `Bearer ${(await ensureDevice()).token}`
    return rawFetch(path, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  }
  let res = await send()
  if (res.status === 401 && init.auth !== false) {
    localStorage.removeItem(DEVICE_KEY)
    res = await send()
  }
  const text = await res.text()
  const body: unknown = text ? JSON.parse(text) : null
  if (!res.ok) throw new KidsApiError(res.status, body)
  return body as T
}

export async function fetchFamily(): Promise<FamilySnapshot | null> {
  try {
    return await request<FamilySnapshot>('/v1/family')
  } catch (error) {
    if (error instanceof KidsApiError && error.status === 404) return null
    throw error
  }
}

export async function fetchTemplates(): Promise<QuestTemplate[]> {
  return (await request<{ templates: QuestTemplate[] }>('/v1/family/templates', { auth: false })).templates
}

export const createFamily = (name: string) =>
  request<FamilySnapshot>('/v1/family', { method: 'POST', body: { name } })

/** Имитация входа через Сбер ID: сразу в общую семью с ребёнком. */
export const sberLinkFamily = (name: string) =>
  request<FamilySnapshot>('/v1/family/sber', { method: 'POST', body: { role: 'parent', name } })

export const createQuest = (templateId: string) =>
  request<FamilySnapshot>('/v1/family/quests', { method: 'POST', body: { templateId } })

export const markQuestDone = (id: string) =>
  request<FamilySnapshot>(`/v1/family/quests/${encodeURIComponent(id)}/done`, { method: 'POST' })

export const cancelQuest = (id: string) =>
  request<FamilySnapshot>(`/v1/family/quests/${encodeURIComponent(id)}/cancel`, { method: 'POST' })

export const leaveFamily = () => request<{ ok: true }>('/v1/family/leave', { method: 'POST' })

export function kidsErrorText(error: unknown, fallback: string): string {
  if (error instanceof KidsApiError) {
    const reason = (error.body as { reason?: unknown } | null)?.reason
    if (typeof reason === 'string') return reason
    if (error.status === 0) return 'Сервер семьи не настроен.'
    return fallback
  }
  return 'Нет связи с сервером семьи. Попробуйте ещё раз.'
}
