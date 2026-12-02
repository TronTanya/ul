/**
 * Единая приёмка семейного MVP.
 * Без рекурсивных spawn: все сценарии импортируются и выполняются здесь.
 *
 * Запуск: npm run verify
 *   = node --import ./backend/loader/register.mjs --experimental-strip-types scripts/verify.mjs
 */

import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

const scenarios = [
  { id: 'coffee', file: './verify-coffee.mjs' },
  { id: 'quest', file: './verify-quest.mjs' },
  { id: 'collection', file: './verify-collection.mjs' },
  { id: 'family-purchases', file: './verify-family-purchases.mjs' },
  { id: 'family-location', file: './verify-family-location.mjs' },
  { id: 'map-list', file: './verify-map-list.mjs' },
  { id: 'map-links', file: './verify-map-links.mjs' },
  { id: 'activity', file: './verify-activity.mjs' },
  { id: 'challenges', file: './verify-challenges.mjs' },
  { id: 'server', file: './verify-server.mjs' },
]

const passed = []
const failed = []

console.log('verify: семейный MVP\n')

for (const scenario of scenarios) {
  resetTestStorage()
  const started = Date.now()
  try {
    const mod = await import(scenario.file)
    if (typeof mod.run !== 'function') {
      throw new Error(`${scenario.file} не экспортирует run()`)
    }
    await mod.run()
    const ms = Date.now() - started
    passed.push(scenario.id)
    console.log(`✓ ${scenario.id} (${ms} ms)`)
  } catch (error) {
    const ms = Date.now() - started
    const message = error instanceof Error ? error.message : String(error)
    failed.push({ id: scenario.id, message })
    console.error(`✗ ${scenario.id} (${ms} ms)`)
    console.error(`  ${message}`)
  }
}

console.log('')
console.log(`Итого: ${passed.length} ok, ${failed.length} fail`)

if (failed.length > 0) {
  console.error('')
  console.error('Упавшие сценарии:')
  for (const item of failed) {
    console.error(`- ${item.id}: ${item.message}`)
  }
  process.exitCode = 1
} else {
  console.log('Сборка готова к показу по логическим проверкам.')
}
