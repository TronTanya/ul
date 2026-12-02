import { PLACE_MUSEUM_ID } from '@shared/data/catalog'
import {
  CHILD_PHONE_SEEDS,
  FAMILY_CHILDREN,
  NELLI_ID,
  type DemoPhoneSnapshot,
} from '@shared/data/family'
import { createId } from '@shared/state/ids'

/** Порог устаревания снимка — 15 минут. */
export const STALE_THRESHOLD_MS = 15 * 60 * 1000

export const FAMILY_LOCATION_STORAGE_KEY = 'ulybka-family-location-v2'
export const FAMILY_LOCATION_VERSION = 2 as const

export type LocationFreshness = 'fresh' | 'stale'

export type PhoneLocationViewState =
  | 'hidden'
  | 'fresh'
  | 'stale'
  | 'unavailable'

export type FamilyLocationState = {
  version: typeof FAMILY_LOCATION_VERSION
  /** Общий доступ к геопозиции детей. */
  sharingEnabled: boolean
  /** Снимки телефонов по id ребёнка. */
  snapshots: Record<string, DemoPhoneSnapshot>
  /** Недоступность по id ребёнка. */
  unavailableById: Record<string, boolean>
}

function seedSnapshots(): Record<string, DemoPhoneSnapshot> {
  const map: Record<string, DemoPhoneSnapshot> = {}
  for (const item of CHILD_PHONE_SEEDS) {
    map[item.participantId] = { ...item }
  }
  return map
}

export function createInitialFamilyLocation(): FamilyLocationState {
  return {
    version: FAMILY_LOCATION_VERSION,
    sharingEnabled: true,
    snapshots: seedSnapshots(),
    unavailableById: {},
  }
}

const CHILD_BASE: Record<
  string,
  { longitude: number; latitude: number; nearbyPlaceId: string }
> = Object.fromEntries(
  CHILD_PHONE_SEEDS.map((item) => [
    item.participantId,
    {
      longitude: item.longitude,
      latitude: item.latitude,
      nearbyPlaceId: item.nearbyPlaceId,
    },
  ]),
)

/** Базовый снимок ребёнка (не координаты устройства). */
export function createDemoSnapshot(
  overrides?: Partial<DemoPhoneSnapshot> & { participantId?: string },
): DemoPhoneSnapshot {
  const participantId = overrides?.participantId ?? NELLI_ID
  const base = CHILD_BASE[participantId] ?? {
    longitude: 129.7302,
    latitude: 62.0314,
    nearbyPlaceId: PLACE_MUSEUM_ID,
  }
  const jitter = () => (Math.random() - 0.5) * 0.004
  return {
    longitude: base.longitude + jitter(),
    latitude: base.latitude + jitter(),
    accuracyM: 35 + Math.round(Math.random() * 40),
    capturedAt: new Date().toISOString(),
    nearbyPlaceId: base.nearbyPlaceId,
    ...overrides,
    participantId,
  }
}

export function getFreshness(
  snapshot: DemoPhoneSnapshot,
  now = Date.now(),
): LocationFreshness {
  const age = now - new Date(snapshot.capturedAt).getTime()
  return age >= STALE_THRESHOLD_MS ? 'stale' : 'fresh'
}

export function getPhoneLocationViewStateForMember(
  state: FamilyLocationState,
  participantId: string,
  now = Date.now(),
): PhoneLocationViewState {
  if (!state.sharingEnabled) return 'hidden'
  if (state.unavailableById[participantId]) return 'unavailable'
  const snapshot = state.snapshots[participantId]
  if (!snapshot) return 'unavailable'
  return getFreshness(snapshot, now)
}

/** Совместимость: состояние для первого ребёнка / выбранного. */
export function getPhoneLocationViewState(
  state: FamilyLocationState,
  now = Date.now(),
  participantId = NELLI_ID,
): PhoneLocationViewState {
  return getPhoneLocationViewStateForMember(state, participantId, now)
}

export function formatSnapshotAgeLabel(
  snapshot: DemoPhoneSnapshot,
  now = Date.now(),
): string {
  const freshness = getFreshness(snapshot, now)
  const diffMs = Math.max(0, now - new Date(snapshot.capturedAt).getTime())
  const mins = Math.round(diffMs / 60000)

  if (freshness === 'stale') {
    const time = new Date(snapshot.capturedAt).toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
    return `Последняя известная геопозиция · ${time}`
  }

  if (mins <= 0) return 'Обновлено только что'
  if (mins === 1) return 'Обновлено 1 мин назад'
  if (mins < 60) return `Обновлено ${mins} мин назад`
  const hours = Math.round(mins / 60)
  if (hours === 1) return 'Обновлено 1 ч назад'
  return `Обновлено ${hours} ч назад`
}

export class FamilyLocationAbortedError extends Error {
  constructor() {
    super('family-location-aborted')
    this.name = 'FamilyLocationAbortedError'
  }
}

/**
 * Симулятор обновления позиции телефона ребёнка.
 * Не использует Geolocation / «Где я?» устройства.
 */
export async function simulateDemoPhoneRefresh(
  participantId: string,
  signal?: AbortSignal,
  delayMs = 600,
): Promise<DemoPhoneSnapshot> {
  const requestId = createId('loc')
  void requestId

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new FamilyLocationAbortedError())
      return
    }
    const timer = window.setTimeout(() => resolve(), delayMs)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new FamilyLocationAbortedError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

  if (signal?.aborted) throw new FamilyLocationAbortedError()
  return createDemoSnapshot({ participantId })
}

/** Для тестов: снимок старше порога устаревания. */
export function createStaleDemoSnapshot(
  ageMs = STALE_THRESHOLD_MS + 60_000,
  participantId = NELLI_ID,
): DemoPhoneSnapshot {
  return createDemoSnapshot({
    participantId,
    capturedAt: new Date(Date.now() - ageMs).toISOString(),
  })
}

export function ensureChildSnapshots(
  snapshots: Record<string, DemoPhoneSnapshot>,
): Record<string, DemoPhoneSnapshot> {
  const next = { ...snapshots }
  for (const child of FAMILY_CHILDREN) {
    if (!next[child.id]) {
      const seed = CHILD_PHONE_SEEDS.find((item) => item.participantId === child.id)
      next[child.id] = seed
        ? { ...seed }
        : createDemoSnapshot({ participantId: child.id })
    }
  }
  return next
}
