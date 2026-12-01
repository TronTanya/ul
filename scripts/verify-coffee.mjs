/**
 * Проверка правил «Мой кофе» без DOM (зеркало coffeeLogic.ts).
 * Этап 3: 4/6 → 6/6 → код → погашение → reload + дубликаты / отмена / replay.
 * Запуск: node scripts/verify-coffee.mjs
 */

const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_BAKERY = 'place-bakery-bodry'
const REQUIRED = 6
const PRESET = 4
const BADGE_FIRST_SIP = 'badge-first-sip'
const DEMO_FIRST_SIP_EVENT = 'demo-preset-first-sip'

function createInitial() {
  return {
    version: 1,
    processedEventIds: [],
    coffee: {
      cycle: { id: 'cycle-a', stamps: 0, stampEventIds: [], activeCouponId: null },
      coupons: [],
      demoPresetApplied: false,
      mainCycleSnapshot: null,
    },
    badges: [],
  }
}

function clone(state) {
  return structuredClone(state)
}

function mark(state, id) {
  if (!state.processedEventIds.includes(id)) state.processedEventIds.push(id)
}

function hasBadge(state, badgeId) {
  return state.badges.some((b) => b.badgeId === badgeId)
}

function unlockFirstSip(state, eventId, at) {
  if (hasBadge(state, BADGE_FIRST_SIP)) return false
  state.badges = [
    {
      badgeId: BADGE_FIRST_SIP,
      earnedAt: at,
      questId: null,
      eventId,
    },
    ...state.badges,
  ]
  return true
}

function getReady(state) {
  const id = state.coffee.cycle.activeCouponId
  if (!id) return null
  const coupon = state.coffee.coupons.find((c) => c.id === id)
  return coupon?.status === 'ready' ? coupon : null
}

function applyPayment(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup' }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved') return { state, changed: true, message: event.outcome }
  if (event.placeId !== PLACE_BAKERY) return { state, changed: true, message: 'other' }
  if (!event.eligibleItem) return { state, changed: true, message: 'item' }
  const active = getReady(state)
  if (active) return { state, changed: true, message: 'hold' }
  if (state.coffee.cycle.stamps >= REQUIRED) return { state, changed: true, message: 'full' }
  state.coffee.cycle.stamps += 1
  state.coffee.cycle.stampEventIds.push(event.eventId)
  state.coffee.demoPresetApplied = false
  state.coffee.mainCycleSnapshot = null
  unlockFirstSip(state, event.eventId, event.at ?? '2026-01-01T00:00:00.000Z')
  if (state.coffee.cycle.stamps < REQUIRED) {
    return { state, changed: true, message: `stamp-${state.coffee.cycle.stamps}` }
  }
  const coupon = {
    id: `coupon-${event.eventId}`,
    code: `ULYBKA-${event.eventId.toUpperCase()}`,
    title: 'Седьмой кофе в подарок',
    status: 'ready',
    cycleId: state.coffee.cycle.id,
    issuedAt: event.at ?? '2026-01-01T00:00:00.000Z',
    redeemedAt: null,
    issueEventId: event.eventId,
    redeemEventId: null,
  }
  state.coffee.coupons = [coupon, ...state.coffee.coupons]
  state.coffee.cycle.activeCouponId = coupon.id
  return { state, changed: true, message: 'coupon' }
}

function applyRedeem(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup-redeem' }
  }
  const coupon = state.coffee.coupons.find((c) => c.id === event.couponId)
  mark(state, event.eventId)
  if (!coupon) return { state, changed: true, message: 'missing' }
  if (coupon.status === 'redeemed') {
    return { state, changed: true, message: 'already-redeemed' }
  }
  if (state.coffee.cycle.activeCouponId !== coupon.id) {
    return { state, changed: true, message: 'inactive' }
  }
  if (event.outcome === 'declined') {
    return { state, changed: true, message: 'declined' }
  }
  if (event.outcome === 'canceled') {
    return { state, changed: true, message: 'canceled' }
  }
  coupon.status = 'redeemed'
  coupon.redeemedAt = event.at ?? '2026-01-03T00:00:00.000Z'
  coupon.redeemEventId = event.eventId
  state.coffee.cycle = { id: 'cycle-b', stamps: 0, stampEventIds: [], activeCouponId: null }
  state.coffee.demoPresetApplied = false
  state.coffee.mainCycleSnapshot = null
  return { state, changed: true, message: 'redeemed' }
}

function applyPreset(input) {
  const state = clone(input)
  if (getReady(state)) return { state: input, changed: false, message: 'blocked' }
  if (!state.coffee.demoPresetApplied) {
    state.coffee.mainCycleSnapshot = structuredClone(state.coffee.cycle)
  }
  const cycleId = 'cycle-preset'
  const ids = []
  for (let i = 1; i <= PRESET; i++) {
    const id = `demo-preset-stamp-${cycleId}-${i}`
    ids.push(id)
    mark(state, id)
  }
  state.coffee.cycle = { id: cycleId, stamps: PRESET, stampEventIds: ids, activeCouponId: null }
  state.coffee.demoPresetApplied = true
  unlockFirstSip(state, DEMO_FIRST_SIP_EVENT, '2026-01-01T00:00:00.000Z')
  mark(state, DEMO_FIRST_SIP_EVENT)
  return { state, changed: true, message: 'preset' }
}

/** Просмотр кода — без изменения состояния (как «Показать на кассе»). */
function showCashierCode(state) {
  const coupon = getReady(state)
  return {
    state,
    changed: false,
    code: coupon?.code ?? null,
    message: coupon ? 'code-shown' : 'no-coupon',
  }
}

/** Атомарная сериализация цикла + купонов + значков (зеркало save/load). */
function reloadProgress(state) {
  return JSON.parse(JSON.stringify(state))
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

const results = []

function check(name, cond) {
  assert(cond, name)
  results.push(name)
}

let state = createInitial()

// --- базовые отказы покупки ---
let r = applyPayment(state, { eventId: 'd1', outcome: 'declined', placeId: PLACE_BAKERY, eligibleItem: true })
state = r.state
check('decline must not stamp', state.coffee.cycle.stamps === 0)

r = applyPayment(state, { eventId: 'c1', outcome: 'canceled', placeId: PLACE_BAKERY, eligibleItem: true })
state = r.state
check('cancel must not stamp', state.coffee.cycle.stamps === 0)

r = applyPayment(state, { eventId: 'o1', outcome: 'approved', placeId: PLACE_CAFE, eligibleItem: true })
state = r.state
check('other partner must not stamp', state.coffee.cycle.stamps === 0)

// --- этап 3 путь: 4/6 → 6/6 → код → отмена → approve → reload ---
r = applyPreset(state)
state = r.state
check('preset 4/6', state.coffee.cycle.stamps === 4)
check('preset unlocks first sip', hasBadge(state, BADGE_FIRST_SIP))

r = applyPayment(state, { eventId: 'p5', outcome: 'approved', placeId: PLACE_BAKERY, eligibleItem: true })
state = r.state
check('fifth stamp → 5/6', state.coffee.cycle.stamps === 5)

r = applyPayment(state, { eventId: 'p6', outcome: 'approved', placeId: PLACE_BAKERY, eligibleItem: true })
state = r.state
check('sixth stamp → 6/6', state.coffee.cycle.stamps === 6)
const ready = getReady(state)
check('one ready coupon issued atomically', !!ready && ready.status === 'ready')
check('exactly one ready coupon', state.coffee.coupons.filter((c) => c.status === 'ready').length === 1)
check('label stays 6 while coupon ready', state.coffee.cycle.stamps === 6)
const couponId = ready.id
const cashierCode = ready.code

// show code does not redeem
const shown = showCashierCode(state)
check('show code does not change state', shown.changed === false && shown.code === cashierCode)
check('coupon still ready after show code', getReady(state)?.id === couponId)

// duplicate purchase approval while coupon ready
r = applyPayment(state, { eventId: 'p5', outcome: 'approved', placeId: PLACE_BAKERY, eligibleItem: true })
check('duplicate purchase approval rejected', r.changed === false)
check('stamps stay 6 after dup purchase', state.coffee.cycle.stamps === 6)
check('still one ready coupon after dup purchase', getReady(state)?.id === couponId)

r = applyPayment(state, { eventId: 'p-extra', outcome: 'approved', placeId: PLACE_BAKERY, eligibleItem: true })
state = r.state
check('new purchase while coupon ready holds at 6', state.coffee.cycle.stamps === 6)
check('no second coupon', state.coffee.coupons.filter((c) => c.status === 'ready').length === 1)

// canceled redemption keeps coupon
r = applyRedeem(state, {
  eventId: 'redeem-cancel',
  couponId,
  outcome: 'canceled',
})
state = r.state
check('canceled redemption keeps stamps at 6', state.coffee.cycle.stamps === 6)
check('canceled redemption keeps ready coupon', getReady(state)?.id === couponId)
check('badge survives canceled redemption', hasBadge(state, BADGE_FIRST_SIP))

// declined redemption keeps coupon
r = applyRedeem(state, {
  eventId: 'redeem-decline',
  couponId,
  outcome: 'declined',
})
state = r.state
check('declined redemption keeps ready coupon', getReady(state)?.id === couponId)

// approved redemption → 0/6 + history + badge
r = applyRedeem(state, {
  eventId: 'redeem-ok',
  couponId,
  outcome: 'approved',
  at: '2026-01-04T12:00:00.000Z',
})
state = r.state
check('approved redeem → 0/6', state.coffee.cycle.stamps === 0)
check('no active ready coupon', getReady(state) === null)
check('coupon in used history', state.coffee.coupons[0].status === 'redeemed')
check('history keeps cashier code', state.coffee.coupons[0].code === cashierCode)
check('badge kept after redeem', hasBadge(state, BADGE_FIRST_SIP))

// duplicate redeem approval / replay of same redeem ID
r = applyRedeem(state, {
  eventId: 'redeem-ok',
  couponId,
  outcome: 'approved',
})
check('duplicate redeem approval ignored', r.changed === false)
check('replay does not reset new cycle stamps', state.coffee.cycle.stamps === 0)

// start new cycle stamps then replay old redeem — must not wipe progress
r = applyPayment(state, {
  eventId: 'new-cycle-1',
  outcome: 'approved',
  placeId: PLACE_BAKERY,
  eligibleItem: true,
})
state = r.state
check('new cycle first stamp', state.coffee.cycle.stamps === 1)
check('badge still present in new cycle', hasBadge(state, BADGE_FIRST_SIP))

r = applyRedeem(state, {
  eventId: 'redeem-ok',
  couponId,
  outcome: 'approved',
})
check('replay after new cycle starts ignored', r.changed === false)
check('new cycle stamps unchanged by replay', state.coffee.cycle.stamps === 1)

r = applyRedeem(state, {
  eventId: 'redeem-old-coupon-again',
  couponId,
  outcome: 'approved',
})
state = r.state
check('already-used coupon does not reset cycle', state.coffee.cycle.stamps === 1)
check('history still one redeemed coupon', state.coffee.coupons.filter((c) => c.status === 'redeemed').length === 1)

// atomic reload persistence
const reloaded = reloadProgress(state)
check('reload stamps', reloaded.coffee.cycle.stamps === 1)
check('reload redeemed history', reloaded.coffee.coupons[0].status === 'redeemed')
check('reload cashier code in history', reloaded.coffee.coupons[0].code === cashierCode)
check('reload first sip badge', reloaded.badges.some((b) => b.badgeId === BADGE_FIRST_SIP))
check('reload processed redeem id', reloaded.processedEventIds.includes('redeem-ok'))
check('reload processed issue id', reloaded.processedEventIds.includes('p6'))

console.log(`verify-coffee: ${results.length} checks passed`)
for (const name of results) {
  console.log(`  ✓ ${name}`)
}
