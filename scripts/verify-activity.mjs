/**
 * Уровни и серии оплат улыбкой (shared/state/activityLogic.ts).
 * Запуск отдельно: npm run verify:activity
 */
import assert from 'node:assert/strict'
import { BADGE_WEEK_STREAK_ID, PLACE_BAKERY_ID, PLACE_CAFE_ID } from '../shared/data/catalog.ts'
import { applyCoffeePayment, createInitialProgress } from '../shared/state/coffeeLogic.ts'
import {
  SMILE_LEVELS,
  STREAK_BADGE_DAYS,
  applyDemoStreak,
  getLevelForPayments,
  getLevelInfo,
  getStreakInfo,
  pluralDays,
  pluralPayments,
  yakutskDayKey,
} from '../shared/state/activityLogic.ts'
import { normalizeProgress } from '../shared/state/progressNormalize.ts'

const DAY = 24 * 60 * 60 * 1000
// Полдень по Якутску (03:00 UTC) — далеко от границы суток.
const BASE = Date.parse('2026-12-02T03:00:00.000Z')
const at = (dayOffset, hour = 0) => new Date(BASE + dayOffset * DAY + hour * 3600_000).toISOString()

function pay(state, eventId, when, extra = {}) {
  return applyCoffeePayment(state, {
    eventId,
    outcome: 'approved',
    placeId: PLACE_BAKERY_ID,
    eligibleItem: true,
    at: when,
    ...extra,
  })
}

export async function run() {
  let checks = 0
  const check = (name, cond) => {
    assert.ok(cond, name)
    checks += 1
  }

  // Уровни
  check('level 1 at 0', getLevelForPayments(0).level === 1)
  check('level 2 at 3', getLevelForPayments(3).level === 2)
  check('level 4 at 12', getLevelForPayments(12).level === 4)
  check('max level at 999', getLevelForPayments(999).level === SMILE_LEVELS.at(-1).level)
  check('plural payments', pluralPayments(1) === '1 оплата' && pluralPayments(3) === '3 оплаты' && pluralPayments(11) === '11 оплат')
  check('plural days', pluralDays(1) === '1 день' && pluralDays(2) === '2 дня' && pluralDays(7) === '7 дней' && pluralDays(21) === '21 день')

  // Якутское время: 23:30 UTC — уже следующий день в Якутске
  check('yakutsk day shift', yakutskDayKey('2026-12-01T23:30:00Z') === '2026-12-02')

  let state = createInitialProgress()
  check('fresh activity empty', state.activity.smilePayments === 0 && state.activity.paymentDays.length === 0)

  // Первая оплата
  let r = pay(state, 'p1', at(0))
  state = r.state
  check('payment counts', state.activity.smilePayments === 1)
  check('day recorded', state.activity.paymentDays.length === 1)
  check('streak 1 today', getStreakInfo(state, at(0, 1)).current === 1)

  // Повтор события и отказ не засчитываются
  r = pay(state, 'p1', at(0))
  check('duplicate ignored', r.state.activity.smilePayments === 1)
  r = pay(state, 'p-declined', at(0), { outcome: 'declined' })
  check('declined ignored', r.state.activity.smilePayments === 1)
  r = pay(state, 'p-canceled', at(0), { outcome: 'canceled' })
  check('canceled ignored', r.state.activity.smilePayments === 1)

  // Оплата у другого партнёра тоже даёт уровень и серию
  r = pay(state, 'p2', at(0, 2), { placeId: PLACE_CAFE_ID })
  state = r.state
  check('other partner counts for level', state.activity.smilePayments === 2)
  check('same day — one day', state.activity.paymentDays.length === 1)

  // Третья оплата — уровень 2 и сообщение об этом
  r = pay(state, 'p3', at(1))
  state = r.state
  check('level up to 2', getLevelInfo(state).current.level === 2)
  check('level up message', /Новый уровень 2/.test(r.message))
  check('streak 2 days', getStreakInfo(state, at(1, 1)).current === 2)
  check('streak message', /Серия: 2 дня/.test(r.message))

  // Вчерашняя оплата держит серию, позавчерашняя — нет
  check('streak alive next day', getStreakInfo(state, at(2)).current === 2)
  check('not active today', getStreakInfo(state, at(2)).activeToday === false)
  check('streak broken after gap', getStreakInfo(state, at(3)).current === 0)
  check('best kept', getStreakInfo(state, at(3)).best === 2)

  // Неделя: 7 точек, сегодня последняя
  const week = getStreakInfo(state, at(1)).week
  check('week has 7 days', week.length === 7 && week[6].isToday && week[6].paid && week[5].paid)

  // Серия 7 дней подряд → значок «Неделя улыбок» один раз
  let s7 = createInitialProgress()
  for (let d = 0; d < STREAK_BADGE_DAYS; d += 1) s7 = pay(s7, `w${d}`, at(d)).state
  check('7-day streak', getStreakInfo(s7, at(6)).current === 7)
  check('week badge earned', s7.badges.some((b) => b.badgeId === BADGE_WEEK_STREAK_ID))
  const s8 = pay(s7, 'w7', at(7)).state
  check('week badge once', s8.badges.filter((b) => b.badgeId === BADGE_WEEK_STREAK_ID).length === 1)

  // Демо-серия: 6 прошлых дней, сегодняшняя оплата даёт значок
  let demo = applyDemoStreak(createInitialProgress(), at(10)).state
  check('demo streak 6 days', getStreakInfo(demo, at(10)).current === 6)
  check('demo applied once', applyDemoStreak(demo, at(10)).changed === false)
  demo = pay(demo, 'demo-today', at(10)).state
  check('demo + today = badge', demo.badges.some((b) => b.badgeId === BADGE_WEEK_STREAK_ID))

  // Старое сохранение без activity читается
  const legacy = structuredClone(createInitialProgress())
  delete legacy.activity
  const normalized = normalizeProgress(legacy)
  check('legacy progress loads', normalized && normalized.activity.smilePayments === 0)
  const roundTrip = normalizeProgress(JSON.parse(JSON.stringify(state)))
  check('roundtrip keeps activity', roundTrip.activity.smilePayments === state.activity.smilePayments)

  console.log(`verify-activity: ${checks} checks passed`)
  return checks
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await run()
}
