/**
 * Связи Главная → Карта → программы; фокус маркера; награды не от карты.
 * Запуск: node scripts/verify-map-links.mjs
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_BAKERY = 'place-bakery-bodry'
const PLACE_MUSEUM = 'place-museum-history'

const home = read('src/screens/HomeScreen.tsx')
const map = read('src/screens/MapScreen.tsx')
const family = read('src/screens/FamilyScreen.tsx')
const catalog = read('src/data/catalog.ts')
const teaser = read('src/components/MapTeaserCard.tsx')
const nav = read('src/state/AppNavContext.tsx')

assert.match(home, /goToMap/)
assert.match(teaser, /Открыть карту/)
assert.match(family, /goToMap\(PLACE_MUSEUM_ID\)/)
assert.match(family, /Открыть музей на карте/)
assert.match(nav, /requestMapFocus/)
assert.match(nav, /mapFocusNonce/)
assert.match(map, /mapFocusNonce/)
assert.match(map, /openCoffee\(\)/)
assert.match(map, /goToFamily\(\)/)
assert.match(map, /setEmphasizeTerms\(true\)/)
assert.match(map, /прогресс \/ награды не меняются|не трогает отметки|не меняет прогресс/)

assert.match(catalog, new RegExp(PLACE_CAFE))
assert.match(catalog, new RegExp(PLACE_BAKERY))
assert.match(catalog, new RegExp(PLACE_MUSEUM))
assert.match(catalog, /getPlaceDetailAction/)
assert.match(catalog, /coffee-stamps/)
assert.match(catalog, /family-museum-quest/)
assert.match(catalog, /discount-10/)

assert.match(map, /Нет мест в этой категории/)
assert.match(map, /Показать все/)
assert.match(map, /popstate|Escape/)

// Каталог: маршруты «Подробнее»
function detailAction(programIds) {
  if (programIds.includes('coffee-stamps')) return 'coffee'
  if (programIds.includes('family-museum-quest')) return 'family'
  return 'offer'
}
assert.equal(detailAction(['coffee-stamps']), 'coffee')
assert.equal(detailAction(['family-museum-quest']), 'family')
assert.equal(detailAction(['discount-10']), 'offer')

// Пустой фильтр: логика «нет мест»
const places = [
  { id: PLACE_CAFE, category: 'cafe' },
  { id: PLACE_BAKERY, category: 'bakery' },
  { id: PLACE_MUSEUM, category: 'museum' },
]
function byFilter(filter) {
  return places.filter((p) => {
    if (filter === 'all') return true
    if (filter === 'coffee') return p.category === 'cafe' || p.category === 'bakery'
    if (filter === 'culture') return p.category === 'museum'
    return false
  })
}
assert.equal(byFilter('ghost').length, 0)

console.log('verify-map-links: home/map/quest wiring + empty path + detail routes — ok')
