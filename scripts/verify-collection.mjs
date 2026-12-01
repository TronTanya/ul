/**
 * Проверка «Знатока района» и связки значков коллекции.
 * Запуск: node scripts/verify-collection.mjs
 */

const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_BAKERY = 'place-bakery-bodry'
const PLACE_MUSEUM = 'place-museum-history'
const BADGE_FIRST_SIP = 'badge-first-sip'
const BADGE_DISTRICT = 'badge-district-expert'
const BADGE_MUSEUM = 'badge-museum-together'
const REQUIRED = 3
const PRESET = 4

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
    quest: {
      questId: 'family-museum-quest',
      status: 'available',
      startedAt: null,
      completedAt: null,
      completionEventId: null,
      participantIds: [],
    },
    district: { visitedPlaceIds: [], creditEventIds: [] },
    badges: [],
  }
}

function clone(s) {
  return structuredClone(s)
}

function mark(s, id) {
  if (!s.processedEventIds.includes(id)) s.processedEventIds.push(id)
}

function hasBadge(s, id) {
  return s.badges.some((b) => b.badgeId === id)
}

function unlockFirstSip(s, eventId, at) {
  if (hasBadge(s, BADGE_FIRST_SIP)) return false
  s.badges = [
    { badgeId: BADGE_FIRST_SIP, earnedAt: at, questId: null, eventId },
    ...s.badges,
  ]
  return true
}

function creditDistrict(s, placeId, eventId, at) {
  const eligible = [PLACE_CAFE, PLACE_BAKERY, PLACE_MUSEUM]
  if (!eligible.includes(placeId)) return { placeAdded: false, unlocked: false }
  if (s.district.creditEventIds.includes(eventId)) {
    return { placeAdded: false, unlocked: false }
  }
  s.district.creditEventIds.push(eventId)
  let placeAdded = false
  if (!s.district.visitedPlaceIds.includes(placeId)) {
    s.district.visitedPlaceIds.push(placeId)
    placeAdded = true
  }
  let unlocked = false
  if (s.district.visitedPlaceIds.length >= REQUIRED && !hasBadge(s, BADGE_DISTRICT)) {
    s.badges = [
      { badgeId: BADGE_DISTRICT, earnedAt: at, questId: null, eventId },
      ...s.badges,
    ]
    unlocked = true
  }
  return { placeAdded, unlocked, visited: s.district.visitedPlaceIds.length }
}

function applyPayment(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup' }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved') return { state, changed: true, message: event.outcome }
  if (!event.eligibleItem) return { state, changed: true, message: 'item' }
  creditDistrict(state, event.placeId, event.eventId, event.at ?? 't')
  if (event.placeId !== PLACE_BAKERY) {
    return { state, changed: true, message: 'other-partner' }
  }
  state.coffee.cycle.stamps += 1
  state.coffee.cycle.stampEventIds.push(event.eventId)
  state.coffee.demoPresetApplied = false
  state.coffee.mainCycleSnapshot = null
  unlockFirstSip(state, event.eventId, event.at ?? 't')
  return { state, changed: true, message: `stamp-${state.coffee.cycle.stamps}` }
}

function applyPreset(input) {
  const state = clone(input)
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
  state.coffee.cycle = {
    id: cycleId,
    stamps: PRESET,
    stampEventIds: ids,
    activeCouponId: null,
  }
  state.coffee.demoPresetApplied = true
  unlockFirstSip(state, 'demo-preset-first-sip', 't')
  mark(state, 'demo-preset-first-sip')
  // Пресет не трогает district.
  return { state, changed: true, message: 'preset' }
}

function applyMuseumVisit(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup-visit' }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved') return { state, changed: true, message: event.outcome }
  if (event.placeId !== PLACE_MUSEUM) return { state, changed: true, message: 'wrong-place' }
  if (state.quest.status === 'available') {
    state.quest.status = 'in_progress'
    state.quest.startedAt = event.at ?? 't'
  }
  if (state.quest.status !== 'in_progress' && !hasBadge(state, BADGE_MUSEUM)) {
    return { state, changed: true, message: 'not-started' }
  }
  if (!hasBadge(state, BADGE_MUSEUM)) {
    state.quest.status = 'completed'
    state.quest.completedAt = event.at ?? 't'
    state.quest.completionEventId = event.eventId
    state.badges = [
      {
        badgeId: BADGE_MUSEUM,
        earnedAt: event.at ?? 't',
        questId: 'family-museum-quest',
        eventId: event.eventId,
      },
      ...state.badges,
    ]
  }
  creditDistrict(state, event.placeId, event.eventId, event.at ?? 't')
  return { state, changed: true, message: 'visit-ok' }
}

function applyRedeem(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup-redeem' }
  }
  const coupon = state.coffee.coupons.find((c) => c.id === event.couponId)
  mark(state, event.eventId)
  if (!coupon || coupon.status !== 'ready') return { state, changed: true, message: 'no' }
  if (event.outcome && event.outcome !== 'approved') {
    return { state, changed: true, message: event.outcome }
  }
  coupon.status = 'redeemed'
  coupon.redeemedAt = event.at ?? 't'
  state.coffee.cycle = {
    id: 'cycle-after-redeem',
    stamps: 0,
    stampEventIds: [],
    activeCouponId: null,
  }
  return { state, changed: true, message: 'redeemed' }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

const checks = []
function check(name, cond) {
  assert(cond, name)
  checks.push(name)
}

let state = createInitial()
check('clean profile: no badges', state.badges.length === 0)
check('clean profile: district 0', state.district.visitedPlaceIds.length === 0)

// 4/6 demo: First Sip without district progress
let r = applyPreset(state)
state = r.state
check('preset stamps 4', state.coffee.cycle.stamps === 4)
check('preset unlocks first sip', hasBadge(state, BADGE_FIRST_SIP))
check('preset does not credit district', state.district.visitedPlaceIds.length === 0)
check('preset does not unlock district', !hasBadge(state, BADGE_DISTRICT))

// Real bakery purchase after preset exits demo and credits bakery
r = applyPayment(state, {
  eventId: 'pay-bakery-1',
  outcome: 'approved',
  placeId: PLACE_BAKERY,
  eligibleItem: true,
})
state = r.state
check('bakery stamp after preset', state.coffee.cycle.stamps === 5)
check('bakery credits district 1', state.district.visitedPlaceIds.length === 1)
check('bakery place id stored', state.district.visitedPlaceIds[0] === PLACE_BAKERY)

// Duplicate event
r = applyPayment(state, {
  eventId: 'pay-bakery-1',
  outcome: 'approved',
  placeId: PLACE_BAKERY,
  eligibleItem: true,
})
check('duplicate event ignored', r.changed === false)
check('district still 1 after dup event', state.district.visitedPlaceIds.length === 1)

// Same venue, new event — no second credit
r = applyPayment(state, {
  eventId: 'pay-bakery-2',
  outcome: 'approved',
  placeId: PLACE_BAKERY,
  eligibleItem: true,
})
state = r.state
check('same venue does not increase district', state.district.visitedPlaceIds.length === 1)

// Cafe eligible purchase — partner not coffee, but district counts
r = applyPayment(state, {
  eventId: 'pay-cafe-1',
  outcome: 'approved',
  placeId: PLACE_CAFE,
  eligibleItem: true,
})
state = r.state
check('cafe credits district 2', state.district.visitedPlaceIds.length === 2)
check('cafe does not add coffee stamp beyond bakery path', state.coffee.cycle.stamps === 6)

// Decline at museum via payment — no credit
r = applyPayment(state, {
  eventId: 'pay-museum-decline',
  outcome: 'declined',
  placeId: PLACE_MUSEUM,
  eligibleItem: true,
})
state = r.state
check('decline does not credit district', state.district.visitedPlaceIds.length === 2)

// Ineligible item at cafe — no credit
r = applyPayment(state, {
  eventId: 'pay-cafe-bad-item',
  outcome: 'approved',
  placeId: PLACE_CAFE,
  eligibleItem: false,
})
state = r.state
check('ineligible item does not credit', state.district.visitedPlaceIds.length === 2)

// Museum visit — third venue + unlock district + museum badge
state.quest.status = 'in_progress'
state.quest.startedAt = 't0'
r = applyMuseumVisit(state, {
  eventId: 'visit-museum-1',
  outcome: 'approved',
  placeId: PLACE_MUSEUM,
  at: 't1',
})
state = r.state
check('museum visit credits district 3', state.district.visitedPlaceIds.length === 3)
check('district badge unlocked with third venue', hasBadge(state, BADGE_DISTRICT))
check('museum badge unlocked', hasBadge(state, BADGE_MUSEUM))
check('first sip still present', hasBadge(state, BADGE_FIRST_SIP))

// Replay museum visit — no extra district / badge
r = applyMuseumVisit(state, {
  eventId: 'visit-museum-1',
  outcome: 'approved',
  placeId: PLACE_MUSEUM,
})
check('dup museum visit ignored', r.changed === false)
check('still one district badge', state.badges.filter((b) => b.badgeId === BADGE_DISTRICT).length === 1)

// Reload persistence
const reloaded = JSON.parse(JSON.stringify(state))
check('reload district count', reloaded.district.visitedPlaceIds.length === 3)
check('reload district badge', reloaded.badges.some((b) => b.badgeId === BADGE_DISTRICT))
check('reload first sip', reloaded.badges.some((b) => b.badgeId === BADGE_FIRST_SIP))
check('reload museum badge', reloaded.badges.some((b) => b.badgeId === BADGE_MUSEUM))
check('three distinct venues', new Set(reloaded.district.visitedPlaceIds).size === 3)

// --- First Sip from clean purchase + persistence after redeem ---
let clean = createInitial()
r = applyPayment(clean, {
  eventId: 'first-real',
  outcome: 'approved',
  placeId: PLACE_BAKERY,
  eligibleItem: true,
  at: '2026-01-05T10:00:00.000Z',
})
clean = r.state
check('first eligible purchase unlocks First Sip', hasBadge(clean, BADGE_FIRST_SIP))
check('first purchase stamps 1', clean.coffee.cycle.stamps === 1)

// Fast-forward to coupon then redeem
for (let i = 2; i <= 6; i++) {
  r = applyPayment(clean, {
    eventId: `fill-${i}`,
    outcome: 'approved',
    placeId: PLACE_BAKERY,
    eligibleItem: true,
  })
  clean = r.state
}
clean.coffee.coupons = [
  {
    id: 'coupon-accept',
    code: 'ULYBKA-ACC',
    title: 'Седьмой кофе в подарок',
    status: 'ready',
    cycleId: clean.coffee.cycle.id,
  },
  ...clean.coffee.coupons,
]
clean.coffee.cycle.stamps = 6
clean.coffee.cycle.activeCouponId = 'coupon-accept'
r = applyRedeem(clean, {
  eventId: 'redeem-accept',
  couponId: 'coupon-accept',
  outcome: 'approved',
})
clean = r.state
check('after redeem stamps 0', clean.coffee.cycle.stamps === 0)
check('First Sip persists after redeem', hasBadge(clean, BADGE_FIRST_SIP))
const afterRedeemReload = JSON.parse(JSON.stringify(clean))
check(
  'First Sip survives reload after redeem',
  afterRedeemReload.badges.some((b) => b.badgeId === BADGE_FIRST_SIP),
)

console.log(`verify-collection: ${checks.length} checks passed`)
for (const name of checks) console.log(`  ✓ ${name}`)
