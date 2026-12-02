import { NELLI_ID, type DemoPurchaseRecord } from '@shared/data/family'
import {
  FAMILY_PURCHASE_STORAGE_KEY,
  FAMILY_PURCHASE_VERSION,
  createInitialFamilyPurchases,
  type FamilyPurchaseState,
} from './familyPurchases'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function normalizePurchase(raw: unknown): DemoPurchaseRecord | null {
  if (!isObject(raw)) return null
  const id = readString(raw.id)
  const participantId = readString(raw.participantId)
  const placeId = readString(raw.placeId)
  const placeTitle = readString(raw.placeTitle)
  const paidAt = readString(raw.paidAt)
  const amountKopecks =
    typeof raw.amountKopecks === 'number' && Number.isFinite(raw.amountKopecks)
      ? Math.max(0, Math.floor(raw.amountKopecks))
      : null
  if (
    !id ||
    !participantId ||
    !placeId ||
    !placeTitle ||
    !paidAt ||
    amountKopecks === null
  ) {
    return null
  }
  if (raw.status !== 'approved') return null
  return {
    id,
    participantId,
    placeId,
    placeTitle,
    amountKopecks,
    paidAt,
    status: 'approved',
  }
}

export function normalizeFamilyPurchases(
  raw: unknown,
): FamilyPurchaseState | null {
  if (!isObject(raw)) return null
  if (raw.version !== FAMILY_PURCHASE_VERSION) return null
  const selectedParticipantId =
    readString(raw.selectedParticipantId) ?? NELLI_ID
  const historyRaw = Array.isArray(raw.history) ? raw.history : []
  const history: DemoPurchaseRecord[] = []
  for (const item of historyRaw) {
    const row = normalizePurchase(item)
    if (row) history.push(row)
  }
  return {
    version: FAMILY_PURCHASE_VERSION,
    selectedParticipantId,
    purchaseAccessEnabled: raw.purchaseAccessEnabled === true,
    history,
  }
}

export function loadFamilyPurchases(): FamilyPurchaseState {
  try {
    const raw = localStorage.getItem(FAMILY_PURCHASE_STORAGE_KEY)
    if (!raw) return createInitialFamilyPurchases()
    const parsed: unknown = JSON.parse(raw)
    return normalizeFamilyPurchases(parsed) ?? createInitialFamilyPurchases()
  } catch {
    return createInitialFamilyPurchases()
  }
}

export function saveFamilyPurchases(state: FamilyPurchaseState): void {
  localStorage.setItem(FAMILY_PURCHASE_STORAGE_KEY, JSON.stringify(state))
}
