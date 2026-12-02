/**
 * Челленджи недели (shared/state/challengeLogic.ts).
 * Запуск отдельно: npm run verify:challenges
 */
import assert from 'node:assert/strict'
import {
  BADGE_CHALLENGER_ID,
  BADGE_FAMILY_WEEK_ID,
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  PLACE_SHOP_ID,
} from '../shared/data/catalog.ts'
import { applyCoffeePayment, createInitialProgress } from '../shared/state/coffeeLogic.ts'
import {
  challengeHistory,
  challengeRewards,
  formatTimeLeft,
  getWeeklyChallenges,
  weekKeyOf,
} from '../shared/state/challengeLogic.ts'
import { normalizeProgress } from '../shared/state/progressNormalize.ts'

const HOUR = 3600_000
const DAY = 24 * HOUR
// Среда, 2 декабря 2026, полдень по Якутску (03:00 UTC).
const WED = Date.parse('2026-12-02T03:00:00.000Z')
const at = (ms) => new Date(ms).toISOString()

function check(name, condition) {
  assert.ok(condition, name)
  console.log(`  ok  ${name}`)
}

function pay(state, eventId, placeId, when, outcome = 'approved') {
  return applyCoffeePayment(state, {
    eventId,
    outcome,
    placeId,
    eligibleItem: true,
    at: at(when),
  }).state
}

const inputsOf = (state, familyDone = []) => ({
  payments: state.activity.recentPayments,
  familyDone,
})

export async function run() {
  console.log('verify-challenges')

  // Неделя: понедельник 00:00 — воскресенье 23:59 по Якутску.
  check('week key: wednesday → monday', weekKeyOf(WED) === '2026-11-30')
  check('week key: sunday 23:30 Yakutsk', weekKeyOf(Date.parse('2026-12-06T14:30:00Z')) === '2026-11-30')
  check('week key: monday 00:30 Yakutsk', weekKeyOf(Date.parse('2026-12-06T15:30:00Z')) === '2026-12-07')

  let state = createInitialProgress()
  let week = getWeeklyChallenges(inputsOf(state), WED)
  check('fresh: nothing done', week.doneCount === 0 && week.items.every((i) => i.current === 0))
  check('three challenges', week.items.length === 3)
  check('time left on wednesday', formatTimeLeft(week.endsAt - WED) === 'Осталось 4 дня')

  // Оплаты: две у одного партнёра, отказ — не в счёт.
  state = pay(state, 'c-1', PLACE_BAKERY_ID, WED)
  state = pay(state, 'c-2', PLACE_BAKERY_ID, WED + HOUR)
  state = pay(state, 'c-3', PLACE_CAFE_ID, WED + 2 * HOUR, 'declined')
  week = getWeeklyChallenges(inputsOf(state), WED + 3 * HOUR)
  const partners = () => week.items.find((i) => i.id === 'partners-3')
  const days = () => week.items.find((i) => i.id === 'smile-days-3')
  check('same partner counts once', partners().current === 1)
  check('declined payment ignored', state.activity.recentPayments.length === 2)
  check('one smile day', days().current === 1)

  // Повтор того же события не добавляет оплату.
  state = pay(state, 'c-2', PLACE_SHOP_ID, WED + 3 * HOUR)
  check('duplicate event ignored', state.activity.recentPayments.length === 2)

  state = pay(state, 'c-4', PLACE_CAFE_ID, WED + DAY)
  state = pay(state, 'c-5', PLACE_SHOP_ID, WED + 2 * DAY)
  week = getWeeklyChallenges(inputsOf(state), WED + 2 * DAY + HOUR)
  check('three partners done', partners().done && partners().current === 3)
  check('three days done', days().done)
  check('partners completed at third partner', partners().completedAt === at(WED + 2 * DAY))

  // Следующая неделя начинается с нуля.
  const next = getWeeklyChallenges(inputsOf(state), WED + 7 * DAY)
  check('new week resets progress', next.doneCount === 0)

  // Семейные задания: только выполненные на этой неделе.
  const family = [
    { id: 'q1', completedAt: WED - 5 * DAY }, // прошлая неделя
    { id: 'q2', completedAt: WED + HOUR },
    { id: 'q3', completedAt: null }, // ещё идёт
  ]
  week = getWeeklyChallenges(inputsOf(state, family), WED + 3 * DAY)
  const fam = () => week.items.find((i) => i.id === 'family-2')
  check('family: one task this week', fam().current === 1 && !fam().done)
  check('not all done yet', !week.allDone)

  const family2 = [...family, { id: 'q4', completedAt: WED + 3 * DAY }]
  week = getWeeklyChallenges(inputsOf(state, family2), WED + 3 * DAY + HOUR)
  check('family: two tasks done', fam().done)
  check('all done this week', week.allDone && week.doneCount === 3)

  // Награды: бонусы за каждый челлендж, значки — один раз.
  const rewards = challengeRewards(inputsOf(state, family2))
  check('bonuses 150 + 100 + 200', rewards.totalBonuses === 450)
  check('family week badge', rewards.badges.some((b) => b.badgeId === BADGE_FAMILY_WEEK_ID))
  check('challenger badge', rewards.badges.some((b) => b.badgeId === BADGE_CHALLENGER_ID))
  check('history has 3 completions', challengeHistory(inputsOf(state, family2)).length === 3)

  // Вторая неделя с тем же результатом: бонусы снова, значки — нет.
  let state2 = state
  state2 = pay(state2, 'n-1', PLACE_BAKERY_ID, WED + 7 * DAY)
  state2 = pay(state2, 'n-2', PLACE_CAFE_ID, WED + 8 * DAY)
  state2 = pay(state2, 'n-3', PLACE_SHOP_ID, WED + 9 * DAY)
  const rewards2 = challengeRewards(inputsOf(state2, family2))
  check('second week adds bonuses', rewards2.totalBonuses === 450 + 250)
  check('badges not duplicated', rewards2.badges.length === rewards.badges.length)

  // Журнал оплат переживает сохранение и загрузку.
  const restored = normalizeProgress(JSON.parse(JSON.stringify(state2)))
  check('recent payments survive storage', restored.activity.recentPayments.length === 7)
  const legacy = JSON.parse(JSON.stringify(state2))
  delete legacy.activity.recentPayments
  check('old saves without log still load', normalizeProgress(legacy).activity.recentPayments.length === 0)

  console.log('verify-challenges: ok')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await run()
}
