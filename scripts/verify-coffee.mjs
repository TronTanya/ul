/**
 * «Мой кофе» — реальные coffeeLogic + saveProgress/loadProgress.
 * Запуск: через npm run verify или
 *   node --import ./backend/loader/register.mjs --experimental-strip-types scripts/verify-coffee.mjs
 */

import assert from 'node:assert/strict'
import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

import {
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  BADGE_FIRST_SIP_ID,
} from '../shared/data/catalog.ts'
import {
  DEMO_PRESET_STAMPS,
  applyCoffeePayment,
  applyCoffeeRedemption,
  applyDemoPreset4of6,
  clearDemoPreset4of6,
  createInitialProgress,
  getCoffeeProgressLabel,
  getReadyCoffeeCoupon,
} from '../shared/state/coffeeLogic.ts'
import { hasBadge } from '../shared/state/questLogic.ts'
import {
  clearProgressStorage,
  loadProgress,
  saveProgress,
} from '../frontend/src/state/progressStorage.ts'

function pay(state, overrides) {
  return applyCoffeePayment(state, {
    eventId: overrides.eventId,
    outcome: overrides.outcome ?? 'approved',
    placeId: overrides.placeId ?? PLACE_BAKERY_ID,
    eligibleItem: overrides.eligibleItem ?? true,
    at: overrides.at ?? '2026-03-01T10:00:00.000Z',
  })
}

function redeem(state, couponId, overrides = {}) {
  return applyCoffeeRedemption(state, {
    eventId: overrides.eventId ?? `redeem-${couponId}`,
    couponId,
    outcome: overrides.outcome ?? 'approved',
    at: overrides.at ?? '2026-03-01T12:00:00.000Z',
  })
}

/** Настоящее сохранение → загрузка через localStorage. */
function persistRoundTrip(state) {
  clearProgressStorage()
  saveProgress(state)
  return loadProgress()
}

export async function run() {
  resetTestStorage()
  clearProgressStorage()

  const results = []
  const check = (name, cond) => {
    assert.ok(cond, name)
    results.push(name)
  }

  let state = createInitialProgress()
  check('new user starts at 0/6', state.coffee.cycle.stamps === 0)
  check('new user has no ready coupon', getReadyCoffeeCoupon(state) === null)
  check('new user not in demo', state.coffee.demoPresetApplied === false)

  let r = pay(state, { eventId: 'decline-1', outcome: 'declined' })
  state = r.state
  check('decline must not stamp', state.coffee.cycle.stamps === 0)

  r = pay(state, { eventId: 'cancel-1', outcome: 'canceled' })
  state = r.state
  check('cancel must not stamp', state.coffee.cycle.stamps === 0)

  r = pay(state, { eventId: 'other-1', placeId: PLACE_CAFE_ID })
  state = r.state
  check('other partner must not stamp', state.coffee.cycle.stamps === 0)

  r = pay(state, { eventId: 'bad-item-1', eligibleItem: false })
  state = r.state
  check('ineligible item must not stamp', state.coffee.cycle.stamps === 0)

  for (let i = 1; i <= 5; i += 1) {
    r = pay(state, { eventId: `fresh-${i}` })
    state = r.state
    check(`fresh stamp ${i}`, state.coffee.cycle.stamps === i)
  }
  check('first sip after first stamp', hasBadge(state, BADGE_FIRST_SIP_ID))

  r = pay(state, { eventId: 'fresh-6' })
  state = r.state
  check('sixth stamp → 6/6', state.coffee.cycle.stamps === 6)
  const readyFresh = getReadyCoffeeCoupon(state)
  check('one ready coupon at 6', !!readyFresh && readyFresh.status === 'ready')
  check(
    'exactly one ready coupon after sixth',
    state.coffee.coupons.filter((c) => c.status === 'ready').length === 1,
  )

  r = pay(state, { eventId: 'fresh-6' })
  check('duplicate sixth event ignored', r.changed === false)

  r = pay(state, { eventId: 'fresh-extra' })
  state = r.state
  check(
    'no second coupon while ready',
    getReadyCoffeeCoupon(state)?.id === readyFresh.id,
  )

  r = redeem(state, readyFresh.id, {
    eventId: 'redeem-fresh',
    outcome: 'canceled',
  })
  state = r.state
  check(
    'canceled redeem keeps coupon',
    getReadyCoffeeCoupon(state)?.id === readyFresh.id,
  )

  r = redeem(state, readyFresh.id, { eventId: 'redeem-fresh-ok' })
  state = r.state
  check('fresh redeem → 0/6', state.coffee.cycle.stamps === 0)
  check('fresh coupon in history', state.coffee.coupons[0].status === 'redeemed')
  check('badge survives fresh redeem', hasBadge(state, BADGE_FIRST_SIP_ID))

  r = pay(state, { eventId: 'main-1' })
  state = r.state
  r = pay(state, { eventId: 'main-2' })
  state = r.state
  check('main progress at 2/6 before demo', state.coffee.cycle.stamps === 2)
  const mainCycleId = state.coffee.cycle.id

  r = applyDemoPreset4of6(state)
  state = r.state
  check('demo starts at 4/6', state.coffee.cycle.stamps === DEMO_PRESET_STAMPS)
  check('demo flag on', state.coffee.demoPresetApplied === true)
  check('main cycle snapshotted', state.coffee.mainCycleSnapshot?.stamps === 2)
  check(
    'demo label visible',
    getCoffeeProgressLabel(state).includes('Демонстрационный прогресс'),
  )

  r = pay(state, { eventId: 'demo-5' })
  state = r.state
  check('demo fifth stamp → 5/6', state.coffee.cycle.stamps === 5)
  check('demo still active after stamp', state.coffee.demoPresetApplied === true)

  r = pay(state, { eventId: 'demo-6' })
  state = r.state
  check('demo sixth stamp → 6/6', state.coffee.cycle.stamps === 6)
  const readyDemo = getReadyCoffeeCoupon(state)
  check('demo issues one coupon', !!readyDemo)

  r = pay(state, { eventId: 'demo-6' })
  check('demo duplicate event ignored', r.changed === false)

  r = redeem(state, readyDemo.id, { eventId: 'redeem-demo-ok' })
  state = r.state
  check('demo redeem → 0/6', state.coffee.cycle.stamps === 0)
  check('demo still flagged after redeem', state.coffee.demoPresetApplied === true)

  r = clearDemoPreset4of6(state)
  state = r.state
  check('exit demo restores 2/6', state.coffee.cycle.stamps === 2)
  check('exit demo restores cycle id', state.coffee.cycle.id === mainCycleId)
  check('demo flag cleared', state.coffee.demoPresetApplied === false)

  const reloaded = persistRoundTrip(state)
  check('storage reload stamps', reloaded.coffee.cycle.stamps === 2)
  check('storage reload demo off', reloaded.coffee.demoPresetApplied === false)
  check(
    'storage reload redeemed history',
    reloaded.coffee.coupons.some((c) => c.status === 'redeemed'),
  )
  check('storage reload first sip', hasBadge(reloaded, BADGE_FIRST_SIP_ID))
  check(
    'storage reload processed issue id',
    reloaded.processedEventIds.includes('fresh-6'),
  )

  const legacy = createInitialProgress()
  legacy.coffee.cycle.stamps = 4
  legacy.coffee.cycle.stampEventIds = ['seed-a', 'seed-b', 'seed-c', 'seed-d']
  const kept = persistRoundTrip(legacy)
  check('old 4/6 balance alone is not wiped', kept.coffee.cycle.stamps === 4)

  console.log(`verify-coffee: ${results.length} checks passed`)
  return results.length
}

const isDirect =
  process.argv[1] &&
  import.meta.url.endsWith(
    process.argv[1].replaceAll('\\', '/').split('/').pop(),
  )

if (isDirect) {
  run()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
