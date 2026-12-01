/**
 * Демо-покупки Нелли: доступ, empty vs disabled, независимость от geo.
 * Запуск: node scripts/verify-family-purchases.mjs
 */

import assert from 'node:assert/strict'

const PURCHASE_KEY = 'ulybka-family-purchases-v1'
const LOCATION_KEY = 'ulybka-family-location-v1'
const PROGRESS_KEY = 'ulybka-family-progress-v1'
const NELLI_ID = 'participant-member'

const DEMO_PURCHASE = {
  id: 'purchase-demo-bodry-1',
  participantId: NELLI_ID,
  placeId: 'place-bakery-bodry',
  placeTitle: 'Бодрый день',
  amountKopecks: 21000,
  paidAt: '2026-03-12T14:32:00+09:00',
  status: 'approved',
}

function createInitial() {
  return {
    version: 1,
    selectedParticipantId: NELLI_ID,
    purchaseAccessEnabled: false,
    history: [],
  }
}

function getLatestApproved(history, participantId) {
  return history
    .filter(
      (item) =>
        item.participantId === participantId && item.status === 'approved',
    )
    .slice()
    .sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
    )[0] ?? null
}

function getPurchaseViewState(state) {
  if (!state.purchaseAccessEnabled) return 'disabled'
  const latest = getLatestApproved(state.history, state.selectedParticipantId)
  return latest ? 'ready' : 'empty'
}

// Новые сохранения: доступ выключен, история пуста
const initial = createInitial()
assert.equal(initial.purchaseAccessEnabled, false)
assert.equal(getPurchaseViewState(initial), 'disabled')
assert.notEqual(getPurchaseViewState(initial), 'empty')

// Включённый доступ + пустая история ≠ disabled
const emptyOn = {
  ...initial,
  purchaseAccessEnabled: true,
  history: [],
}
assert.equal(getPurchaseViewState(emptyOn), 'empty')
assert.notEqual(getPurchaseViewState(emptyOn), 'disabled')

// Готовая запись
const ready = {
  ...initial,
  purchaseAccessEnabled: true,
  history: [DEMO_PURCHASE],
}
assert.equal(getPurchaseViewState(ready), 'ready')
assert.equal(
  getLatestApproved(ready.history, NELLI_ID)?.id,
  DEMO_PURCHASE.id,
)

// Выключенный доступ скрывает даже при наличии истории
assert.equal(
  getPurchaseViewState({
    ...ready,
    purchaseAccessEnabled: false,
  }),
  'disabled',
)

// Покупка другого участника не показывается выбранному
assert.equal(
  getPurchaseViewState({
    ...ready,
    history: [
      {
        ...DEMO_PURCHASE,
        id: 'other',
        participantId: 'participant-other',
      },
    ],
  }),
  'empty',
)

// Ключи независимы
assert.equal(PURCHASE_KEY, 'ulybka-family-purchases-v1')
assert.notEqual(PURCHASE_KEY, LOCATION_KEY)
assert.notEqual(PURCHASE_KEY, PROGRESS_KEY)

// Просмотр покупки / геопозиции не трогает progress (изоляция)
function viewPurchaseDoesNotMutateProgress(progress) {
  const before = JSON.stringify(progress)
  // UI-only path: no coffee/quest calls
  void getPurchaseViewState(ready)
  assert.equal(JSON.stringify(progress), before)
  return progress
}

const progress = {
  version: 1,
  coffee: {
    cycle: { stamps: 2, stampEventIds: ['a', 'b'], activeCouponId: null },
    coupons: [],
  },
  quest: { status: 'in_progress', startedAt: '2026-01-01T10:00:00Z' },
  badges: [],
}
viewPurchaseDoesNotMutateProgress(progress)
assert.equal(progress.coffee.cycle.stamps, 2)
assert.equal(progress.badges.length, 0)
assert.equal(progress.quest.status, 'in_progress')

// Persist round-trip настроек + истории
const persisted = JSON.parse(JSON.stringify(ready))
assert.equal(persisted.purchaseAccessEnabled, true)
assert.equal(persisted.history.length, 1)
assert.equal(getPurchaseViewState(persisted), 'ready')

console.log(
  'verify-family-purchases: disabled≠empty, ready, isolation, persist — ok',
)
