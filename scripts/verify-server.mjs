/**
 * Сценарий сервера: API поверх SQLite в памяти.
 * Запуск отдельно: npm run verify:server
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createHandler } from '../backend/app.mjs'
import { openDatabase } from '../backend/db.mjs'

export async function run() {
  const store = openDatabase(':memory:')
  const server = createServer(createHandler({ store, adminToken: 'dev-admin-token' }))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const user = 'user-verify-0001'

  const call = async (method, path, body, headers = { 'X-Ulybka-User': user }) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: res.status, json: await res.json() }
  }

  try {
    assert.equal((await call('GET', '/api/health')).json.ok, true)
    const catalog = await call('GET', '/api/catalog', undefined, {})
    assert.ok(catalog.json.places.length > 0, 'каталог мест пуст')

    // Без ID пользователя — 401.
    assert.equal((await call('GET', '/api/progress', undefined, {})).status, 401)

    const initial = await call('GET', '/api/progress')
    assert.equal(initial.json.state.coffee.cycle.stamps, 0)

    // Шесть покупок → купон; повтор события ничего не начисляет.
    let last
    for (let i = 1; i <= 6; i += 1) {
      last = await call('POST', '/api/coffee/payments', {
        eventId: `pay-${i}`,
        outcome: 'approved',
        placeId: 'place-bakery-bodry',
        eligibleItem: true,
      })
      assert.equal(last.status, 200)
    }
    assert.equal(last.json.state.coffee.cycle.stamps, 6)
    assert.equal(last.json.state.coffee.coupons.length, 1)
    const repeat = await call('POST', '/api/coffee/payments', {
      eventId: 'pay-6',
      outcome: 'approved',
      placeId: 'place-bakery-bodry',
      eligibleItem: true,
    })
    assert.equal(repeat.json.changed, false, 'повтор события изменил прогресс')

    // Отказ не начисляет.
    const declined = await call('POST', '/api/coffee/payments', {
      eventId: 'pay-declined',
      outcome: 'declined',
      placeId: 'place-bakery-bodry',
      eligibleItem: true,
    })
    assert.equal(declined.json.state.coffee.cycle.stamps, 6)

    // Погашение → новый цикл 0 из 6, купон в истории.
    const redeemed = await call('POST', '/api/coffee/redemptions', { eventId: 'r-1' })
    assert.equal(redeemed.json.state.coffee.cycle.stamps, 0)
    assert.equal(redeemed.json.state.coffee.coupons[0].status, 'redeemed')

    // Прогресс сохраняется между запросами.
    const reread = await call('GET', '/api/progress')
    assert.equal(reread.json.state.coffee.coupons[0].status, 'redeemed')

    // Квест: старт → визит в музей → значок, повтор не дублирует значок.
    assert.equal(
      (await call('POST', '/api/quest/start')).json.state.quest.status,
      'in_progress',
    )
    const visit = {
      eventId: 'visit-1',
      outcome: 'approved',
      placeId: 'place-museum-history',
    }
    const done = await call('POST', '/api/quest/visits', visit)
    assert.equal(done.json.state.quest.status, 'completed')
    const badgesAfter = done.json.state.badges.length
    const again = await call('POST', '/api/quest/visits', { ...visit, eventId: 'visit-2' })
    assert.equal(again.json.state.badges.length, badgesAfter, 'второй значок за квест')

    // Пользователи изолированы.
    const other = await call('GET', '/api/progress', undefined, {
      'X-Ulybka-User': 'user-verify-0002',
    })
    assert.equal(other.json.state.coffee.coupons.length, 0)

    // Валидация входа.
    assert.equal(
      (await call('POST', '/api/coffee/payments', { outcome: 'hack', placeId: 'x' })).status,
      400,
    )

    // Метрики из брифа — только с admin-токеном.
    assert.equal((await call('GET', '/api/metrics', undefined, {})).status, 401)
    const metrics = (
      await call('GET', '/api/metrics', undefined, { 'X-Admin-Token': 'dev-admin-token' })
    ).json
    assert.equal(metrics.users, 2)
    assert.equal(metrics.mau, 1)
    assert.equal(metrics.smilePayments.approved, 6)
    assert.equal(metrics.engagement.usersWithBadges, 1)

    // Демо-серия и уровень на сервере.
    const demo = await call('POST', '/api/activity/demo-streak')
    assert.equal(demo.status, 200)
    assert.equal(demo.json.state.activity.demoStreakApplied, true)
    assert.equal(demo.json.state.activity.paymentDays.length >= 6, true)
    const again2 = await call('POST', '/api/activity/demo-streak')
    assert.equal(again2.json.changed, false, 'демо-серия включается один раз')

    // Сброс.
    const reset = await call('POST', '/api/progress/reset')
    assert.equal(reset.json.state.badges.length, 0)
  } finally {
    await new Promise((resolve) => server.close(resolve))
    store.close()
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await run()
  console.log('✓ server')
}
