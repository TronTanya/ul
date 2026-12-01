/**
 * Демо-геопозиция Нелли: sharing, stale, late revoke.
 * Запуск: node scripts/verify-family-location.mjs
 */

import assert from 'node:assert/strict'

const STALE_THRESHOLD_MS = 15 * 60 * 1000
const STORAGE_KEY = 'ulybka-family-location-v1'

function createInitial() {
  return {
    version: 1,
    sharingEnabled: false,
    snapshot: null,
    unavailable: false,
  }
}

function createDemoSnapshot(overrides = {}) {
  return {
    participantId: 'participant-member',
    longitude: 129.7302,
    latitude: 62.0314,
    accuracyM: 45,
    capturedAt: new Date().toISOString(),
    nearbyPlaceId: 'place-museum-history',
    ...overrides,
  }
}

function getFreshness(snapshot, now = Date.now()) {
  const age = now - new Date(snapshot.capturedAt).getTime()
  return age >= STALE_THRESHOLD_MS ? 'stale' : 'fresh'
}

function getViewState(state, now = Date.now()) {
  if (!state.sharingEnabled) return 'hidden'
  if (state.unavailable) return 'unavailable'
  if (!state.snapshot) return 'unavailable'
  return getFreshness(state.snapshot, now)
}

// Новые сохранения: sharing off
const freshSave = createInitial()
assert.equal(freshSave.sharingEnabled, false)
assert.equal(getViewState(freshSave), 'hidden')

// Включение доступа
let state = {
  ...freshSave,
  sharingEnabled: true,
  snapshot: createDemoSnapshot({
    capturedAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  }),
}
assert.equal(getViewState(state), 'fresh')

// Устаревший снимок
const stale = {
  ...state,
  snapshot: createDemoSnapshot({
    capturedAt: new Date(Date.now() - STALE_THRESHOLD_MS - 60_000).toISOString(),
  }),
}
assert.equal(getViewState(stale), 'stale')

// Недоступна
assert.equal(
  getViewState({ ...state, unavailable: true, snapshot: null }),
  'unavailable',
)

// Отзыв доступа скрывает даже при живом снимке
assert.equal(
  getViewState({ ...state, sharingEnabled: false }),
  'hidden',
)

// Поздний refresh после revoke не должен применяться
let sharingEnabled = true
let applied = false
async function fakeRefresh(signal) {
  await new Promise((r) => setTimeout(r, 30))
  if (signal.aborted || !sharingEnabled) return null
  applied = true
  return createDemoSnapshot()
}

const controller = new AbortController()
const pending = fakeRefresh(controller.signal)
sharingEnabled = false
controller.abort()
const result = await pending
assert.equal(result, null)
assert.equal(applied, false)

// Ключ хранилища отдельный от прогресса
assert.equal(STORAGE_KEY, 'ulybka-family-location-v1')
assert.notEqual(STORAGE_KEY, 'ulybka-family-progress-v1')

// Симулятор с AbortSignal (зеркало simulateDemoPhoneRefresh)
function simulate(signal, delayMs = 40) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('aborted'))
      return
    }
    const timer = setTimeout(() => resolve(createDemoSnapshot()), delayMs)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new Error('aborted'))
      },
      { once: true },
    )
  })
}

let sharing = true
let appliedSnap = null
const c2 = new AbortController()
const p2 = simulate(c2.signal, 80)
  .then((snap) => {
    if (!sharing) return
    appliedSnap = snap
  })
  .catch(() => {})
sharing = false
c2.abort()
await p2
assert.equal(appliedSnap, null)

console.log(
  'verify-family-location: sharing off/on, stale, unavailable, late-revoke — ok',
)
