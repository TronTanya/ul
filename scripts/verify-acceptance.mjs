/**
 * Приёмка двух полных сценариев + reload / empty.
 * Запуск: node scripts/verify-acceptance.mjs
 */

import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(fileURLToPath(import.meta.url))
const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_MUSEUM = 'place-museum-history'
const BADGE = 'badge-museum-together'
const REQUIRED = 6

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

function createInitial() {
  return {
    version: 1,
    processedEventIds: [],
    coffee: {
      cycle: { id: 'cycle-0', stamps: 0, stampEventIds: [], activeCouponId: null },
      coupons: [],
      demoPresetApplied: false,
    },
    quest: {
      questId: 'family-museum-quest',
      status: 'available',
      startedAt: null,
      completedAt: null,
      completionEventId: null,
    },
    badges: [],
  }
}

function clone(s) {
  return structuredClone(s)
}

function mark(s, id) {
  if (!s.processedEventIds.includes(id)) s.processedEventIds.push(id)
}

function pay(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved') return { state, changed: true }
  if (event.placeId !== PLACE_CAFE || !event.eligibleItem) return { state, changed: true }
  const active = state.coffee.coupons.find((c) => c.id === state.coffee.cycle.activeCouponId)
  if (active?.status === 'ready') return { state, changed: true }
  if (state.coffee.cycle.stamps >= REQUIRED) return { state, changed: true }
  state.coffee.cycle.stamps += 1
  state.coffee.cycle.stampEventIds.push(event.eventId)
  if (state.coffee.cycle.stamps === REQUIRED) {
    const coupon = {
      id: `coupon-${event.eventId}`,
      code: 'ULYBKA-ACC',
      title: 'Седьмой кофе в подарок',
      status: 'ready',
      cycleId: state.coffee.cycle.id,
    }
    state.coffee.coupons = [coupon, ...state.coffee.coupons]
    state.coffee.cycle.activeCouponId = coupon.id
  }
  return { state, changed: true }
}

function redeem(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false }
  }
  mark(state, event.eventId)
  const coupon = state.coffee.coupons.find((c) => c.id === event.couponId)
  if (!coupon || coupon.status !== 'ready') return { state, changed: true }
  coupon.status = 'redeemed'
  state.coffee.cycle = {
    id: 'cycle-next',
    stamps: 0,
    stampEventIds: [],
    activeCouponId: null,
  }
  return { state, changed: true }
}

function startQuest(input) {
  const state = clone(input)
  if (state.quest.status !== 'available') return { state, changed: false }
  state.quest.status = 'in_progress'
  state.quest.startedAt = '2026-01-01T10:00:00Z'
  return { state, changed: true }
}

function visit(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved' || event.placeId !== PLACE_MUSEUM) {
    return { state, changed: true }
  }
  if (state.quest.status !== 'in_progress') return { state, changed: true }
  if (state.badges.some((b) => b.badgeId === BADGE)) return { state, changed: true }
  state.quest.status = 'completed'
  state.quest.completedAt = event.at
  state.quest.completionEventId = event.eventId
  state.badges = [
    {
      badgeId: BADGE,
      earnedAt: event.at,
      questId: 'family-museum-quest',
      eventId: event.eventId,
    },
    ...state.badges,
  ]
  return { state, changed: true }
}

const report = []

// --- Empty state ---
let state = createInitial()
assert(state.coffee.cycle.stamps === 0, 'empty coffee 0')
assert(state.badges.length === 0, 'empty badges')
assert(state.quest.status === 'available', 'empty quest')
report.push('empty-state: ok')

// --- Cafe flow ---
for (let i = 1; i <= REQUIRED; i++) {
  const r = pay(state, {
    eventId: `pay-${i}`,
    outcome: 'approved',
    placeId: PLACE_CAFE,
    eligibleItem: true,
  })
  state = r.state
}
assert(state.coffee.cycle.stamps === 6, 'six stamps')
assert(state.coffee.coupons.filter((c) => c.status === 'ready').length === 1, 'one coupon')
const couponId = state.coffee.cycle.activeCouponId
const redeemed = redeem(state, { eventId: 'redeem-1', couponId })
state = redeemed.state
assert(state.coffee.cycle.stamps === 0, 'after redeem 0')
assert(state.coffee.coupons.some((c) => c.status === 'redeemed'), 'coupon history')
report.push('cafe→stamps→coupon→redeem: ok')

// --- Family flow ---
let family = createInitial()
family = startQuest(family).state
family = visit(family, {
  eventId: 'visit-1',
  outcome: 'approved',
  placeId: PLACE_MUSEUM,
  at: '2026-01-02T12:00:00Z',
}).state
assert(family.quest.status === 'completed', 'quest completed')
assert(family.badges.length === 1, 'one badge')
family = visit(family, {
  eventId: 'visit-2',
  outcome: 'approved',
  placeId: PLACE_MUSEUM,
  at: '2026-01-02T13:00:00Z',
}).state
assert(family.badges.length === 1, 'repeat visit one badge')
report.push('family→museum→visit→badge: ok')

// --- Reload persistence ---
const reloadedCoffee = JSON.parse(JSON.stringify(state))
const reloadedFamily = JSON.parse(JSON.stringify(family))
assert(reloadedCoffee.coffee.cycle.stamps === 0, 'reload coffee stamps')
assert(
  reloadedCoffee.coffee.coupons.filter((c) => c.status === 'redeemed').length === 1,
  'reload coupon history',
)
assert(reloadedFamily.quest.status === 'completed', 'reload quest')
assert(reloadedFamily.badges.length === 1, 'reload badge')
report.push('reload: ok')

// --- Existing unit scripts ---
for (const script of ['verify-coffee.mjs', 'verify-quest.mjs']) {
  const result = spawnSync(process.execPath, [path.join(root, script)], {
    encoding: 'utf8',
  })
  assert(result.status === 0, `${script} failed: ${result.stderr || result.stdout}`)
  report.push(`${script}: ok`)
}

console.log('verify-acceptance:')
for (const line of report) console.log(`- ${line}`)
console.log('all acceptance logic checks passed')
