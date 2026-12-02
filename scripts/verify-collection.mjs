/**
 * Коллекция / «Знаток района» — реальные coffee/quest/district + save/load.
 */

import assert from 'node:assert/strict'
import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

import {
  BADGE_DISTRICT_EXPERT_ID,
  BADGE_FIRST_SIP_ID,
  BADGE_MUSEUM_TOGETHER_ID,
  FAMILY_QUEST,
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
} from '../shared/data/catalog.ts'
import { QUEST_DEMO_MEMBERS } from '../shared/data/family.ts'
import {
  applyCoffeePayment,
  applyCoffeeRedemption,
  applyDemoPreset4of6,
  createInitialProgress,
  getReadyCoffeeCoupon,
} from '../shared/state/coffeeLogic.ts'
import { getDistrictVisitedCount } from '../shared/state/districtLogic.ts'
import {
  completeDemoMuseumVisit,
  hasBadge,
} from '../shared/state/questLogic.ts'
import {
  clearProgressStorage,
  loadProgress,
  saveProgress,
} from '../frontend/src/state/progressStorage.ts'

function pay(state, overrides) {
  return applyCoffeePayment(state, {
    eventId: overrides.eventId,
    outcome: overrides.outcome ?? 'approved',
    placeId: overrides.placeId,
    eligibleItem: overrides.eligibleItem ?? true,
    at: overrides.at ?? '2026-01-05T10:00:00.000Z',
  })
}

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
  check('clean profile: no badges', state.badges.length === 0)
  check('clean profile: district 0', getDistrictVisitedCount(state) === 0)

  let r = applyDemoPreset4of6(state)
  state = r.state
  check('preset stamps 4', state.coffee.cycle.stamps === 4)
  check('preset unlocks first sip', hasBadge(state, BADGE_FIRST_SIP_ID))
  check('preset does not credit district', getDistrictVisitedCount(state) === 0)
  check(
    'preset does not unlock district',
    !hasBadge(state, BADGE_DISTRICT_EXPERT_ID),
  )

  r = pay(state, {
    eventId: 'pay-bakery-1',
    placeId: PLACE_BAKERY_ID,
  })
  state = r.state
  check('bakery stamp after preset', state.coffee.cycle.stamps === 5)
  check('bakery credits district 1', getDistrictVisitedCount(state) === 1)
  check(
    'bakery place id stored',
    state.district.visitedPlaceIds[0] === PLACE_BAKERY_ID,
  )

  r = pay(state, {
    eventId: 'pay-bakery-1',
    placeId: PLACE_BAKERY_ID,
  })
  check('duplicate event ignored', r.changed === false)
  check('district still 1 after dup event', getDistrictVisitedCount(state) === 1)

  r = pay(state, {
    eventId: 'pay-bakery-2',
    placeId: PLACE_BAKERY_ID,
  })
  state = r.state
  check(
    'same venue does not increase district',
    getDistrictVisitedCount(state) === 1,
  )

  r = pay(state, {
    eventId: 'pay-cafe-1',
    placeId: PLACE_CAFE_ID,
  })
  state = r.state
  check('cafe credits district 2', getDistrictVisitedCount(state) === 2)
  check(
    'cafe does not add coffee stamp beyond bakery path',
    state.coffee.cycle.stamps === 6,
  )

  r = pay(state, {
    eventId: 'pay-museum-decline',
    outcome: 'declined',
    placeId: PLACE_MUSEUM_ID,
  })
  state = r.state
  check('decline does not credit district', getDistrictVisitedCount(state) === 2)

  r = pay(state, {
    eventId: 'pay-cafe-bad-item',
    placeId: PLACE_CAFE_ID,
    eligibleItem: false,
  })
  state = r.state
  check('ineligible item does not credit', getDistrictVisitedCount(state) === 2)

  // Добиваем купон если ещё нет (после cafe stamps уже 6)
  let ready = getReadyCoffeeCoupon(state)
  if (!ready && state.coffee.cycle.stamps < 6) {
    for (let i = state.coffee.cycle.stamps + 1; i <= 6; i += 1) {
      r = pay(state, {
        eventId: `fill-${i}`,
        placeId: PLACE_BAKERY_ID,
      })
      state = r.state
    }
    ready = getReadyCoffeeCoupon(state)
  }

  r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: 'visit-museum-1',
    at: '2026-01-06T12:00:00.000Z',
  })
  state = r.state
  check('museum visit credits district 3', getDistrictVisitedCount(state) === 3)
  check(
    'district badge unlocked with third venue',
    hasBadge(state, BADGE_DISTRICT_EXPERT_ID),
  )
  check('museum badge unlocked', hasBadge(state, BADGE_MUSEUM_TOGETHER_ID))
  check('first sip still present', hasBadge(state, BADGE_FIRST_SIP_ID))

  r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: 'visit-museum-1',
  })
  check(
    'dup museum visit keeps one district badge',
    r.state.badges.filter((b) => b.badgeId === BADGE_DISTRICT_EXPERT_ID).length ===
      1,
  )

  const reloaded = persistRoundTrip(state)
  check('storage reload district count', getDistrictVisitedCount(reloaded) === 3)
  check(
    'storage reload district badge',
    hasBadge(reloaded, BADGE_DISTRICT_EXPERT_ID),
  )
  check('storage reload first sip', hasBadge(reloaded, BADGE_FIRST_SIP_ID))
  check(
    'storage reload museum badge',
    hasBadge(reloaded, BADGE_MUSEUM_TOGETHER_ID),
  )
  check(
    'three distinct venues',
    new Set(reloaded.district.visitedPlaceIds).size === 3,
  )

  let clean = createInitialProgress()
  r = pay(clean, {
    eventId: 'first-real',
    placeId: PLACE_BAKERY_ID,
  })
  clean = r.state
  check(
    'first eligible purchase unlocks First Sip',
    hasBadge(clean, BADGE_FIRST_SIP_ID),
  )
  check('first purchase stamps 1', clean.coffee.cycle.stamps === 1)

  for (let i = 2; i <= 6; i += 1) {
    r = pay(clean, {
      eventId: `fill-clean-${i}`,
      placeId: PLACE_BAKERY_ID,
    })
    clean = r.state
  }
  const coupon = getReadyCoffeeCoupon(clean)
  check('clean path has ready coupon', !!coupon)
  r = applyCoffeeRedemption(clean, {
    eventId: 'redeem-accept',
    couponId: coupon.id,
    outcome: 'approved',
    at: '2026-01-07T12:00:00.000Z',
  })
  clean = r.state
  check('after redeem stamps 0', clean.coffee.cycle.stamps === 0)
  check('First Sip persists after redeem', hasBadge(clean, BADGE_FIRST_SIP_ID))
  const afterRedeemReload = persistRoundTrip(clean)
  check(
    'First Sip survives storage reload after redeem',
    hasBadge(afterRedeemReload, BADGE_FIRST_SIP_ID),
  )

  console.log(`verify-collection: ${results.length} checks passed`)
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
