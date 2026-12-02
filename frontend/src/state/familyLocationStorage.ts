import type { DemoPhoneSnapshot } from '@shared/data/family'
import {
  FAMILY_LOCATION_STORAGE_KEY,
  FAMILY_LOCATION_VERSION,
  createInitialFamilyLocation,
  ensureChildSnapshots,
  type FamilyLocationState,
} from './familyLocation'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function normalizeSnapshot(raw: unknown): DemoPhoneSnapshot | null {
  if (!isObject(raw)) return null
  const participantId = readString(raw.participantId)
  const nearbyPlaceId = readString(raw.nearbyPlaceId)
  const capturedAt = readString(raw.capturedAt)
  const longitude =
    typeof raw.longitude === 'number' && Number.isFinite(raw.longitude)
      ? raw.longitude
      : null
  const latitude =
    typeof raw.latitude === 'number' && Number.isFinite(raw.latitude)
      ? raw.latitude
      : null
  const accuracyM =
    typeof raw.accuracyM === 'number' && Number.isFinite(raw.accuracyM)
      ? raw.accuracyM
      : null
  if (
    !participantId ||
    !nearbyPlaceId ||
    !capturedAt ||
    longitude === null ||
    latitude === null ||
    accuracyM === null
  ) {
    return null
  }
  return {
    participantId,
    nearbyPlaceId,
    capturedAt,
    longitude,
    latitude,
    accuracyM,
  }
}

function normalizeSnapshots(
  raw: unknown,
): Record<string, DemoPhoneSnapshot> {
  if (!isObject(raw)) return {}
  const result: Record<string, DemoPhoneSnapshot> = {}
  for (const [key, value] of Object.entries(raw)) {
    const snapshot = normalizeSnapshot(value)
    if (snapshot) result[key] = snapshot
  }
  return result
}

function normalizeUnavailable(
  raw: unknown,
): Record<string, boolean> {
  if (!isObject(raw)) return {}
  const result: Record<string, boolean> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (value === true) result[key] = true
  }
  return result
}

export function normalizeFamilyLocation(
  raw: unknown,
): FamilyLocationState | null {
  if (!isObject(raw)) return null
  if (raw.version !== FAMILY_LOCATION_VERSION) return null
  return {
    version: FAMILY_LOCATION_VERSION,
    sharingEnabled: raw.sharingEnabled === true,
    snapshots: ensureChildSnapshots(normalizeSnapshots(raw.snapshots)),
    unavailableById: normalizeUnavailable(raw.unavailableById),
  }
}

export function loadFamilyLocation(): FamilyLocationState {
  try {
    const raw = localStorage.getItem(FAMILY_LOCATION_STORAGE_KEY)
    if (!raw) return createInitialFamilyLocation()
    const parsed: unknown = JSON.parse(raw)
    return normalizeFamilyLocation(parsed) ?? createInitialFamilyLocation()
  } catch {
    return createInitialFamilyLocation()
  }
}

export function saveFamilyLocation(state: FamilyLocationState): void {
  localStorage.setItem(FAMILY_LOCATION_STORAGE_KEY, JSON.stringify(state))
}
