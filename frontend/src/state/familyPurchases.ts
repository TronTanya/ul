import {
  CHILD_PURCHASE_SEEDS,
  NELLI_ID,
  type DemoPurchaseRecord,
} from '@shared/data/family'

export const FAMILY_PURCHASE_STORAGE_KEY = 'ulybka-family-purchases-v2'
export const FAMILY_PURCHASE_VERSION = 2 as const

export type PurchaseViewState = 'disabled' | 'empty' | 'ready'

export type FamilyPurchaseState = {
  version: typeof FAMILY_PURCHASE_VERSION
  /** Выбранный ребёнок в профиле семьи. */
  selectedParticipantId: string
  /** Доступ к покупкам детей. */
  purchaseAccessEnabled: boolean
  /** Подтверждённые покупки всех участников. */
  history: DemoPurchaseRecord[]
}

export function createInitialFamilyPurchases(): FamilyPurchaseState {
  return {
    version: FAMILY_PURCHASE_VERSION,
    selectedParticipantId: NELLI_ID,
    purchaseAccessEnabled: true,
    history: CHILD_PURCHASE_SEEDS.map((item) => ({ ...item })),
  }
}

/** Семя покупки для выбранного ребёнка (настройки). */
export function createChildPurchaseSeed(
  participantId: string,
): DemoPurchaseRecord {
  const existing = CHILD_PURCHASE_SEEDS.find(
    (item) => item.participantId === participantId,
  )
  if (existing) {
    return {
      ...existing,
      id: `${existing.id}-${Date.now()}`,
      paidAt: new Date().toISOString(),
    }
  }
  return {
    id: `purchase-${participantId}-${Date.now()}`,
    participantId,
    placeId: 'place-bakery-bodry',
    placeTitle: 'Бодрый день',
    amountKopecks: 20000,
    paidAt: new Date().toISOString(),
    status: 'approved',
  }
}

/** @deprecated */
export function createNelliDemoPurchaseSeed(): DemoPurchaseRecord {
  return createChildPurchaseSeed(NELLI_ID)
}

export function getApprovedPurchasesForMember(
  history: readonly DemoPurchaseRecord[],
  participantId: string,
): DemoPurchaseRecord[] {
  return history
    .filter(
      (item) =>
        item.participantId === participantId && item.status === 'approved',
    )
    .slice()
    .sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
    )
}

export function getLatestApprovedPurchase(
  history: readonly DemoPurchaseRecord[],
  participantId: string,
): DemoPurchaseRecord | null {
  return getApprovedPurchasesForMember(history, participantId)[0] ?? null
}

export function getPurchaseViewStateForMember(
  state: FamilyPurchaseState,
  participantId: string,
): PurchaseViewState {
  if (!state.purchaseAccessEnabled) return 'disabled'
  const latest = getLatestApprovedPurchase(state.history, participantId)
  return latest ? 'ready' : 'empty'
}

export function getPurchaseViewState(
  state: FamilyPurchaseState,
): PurchaseViewState {
  return getPurchaseViewStateForMember(state, state.selectedParticipantId)
}
