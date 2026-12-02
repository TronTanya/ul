/**
 * Список мест на карте — реальный каталог и фильтры.
 */

import assert from 'node:assert/strict'
import { installTestEnv } from './lib/test-env.mjs'

installTestEnv()

import {
  MAP_FILTERS,
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
  PLACES,
  getPlaceById,
  getPlaceDetailAction,
  getPlacesByCategory,
  placeMatchesFilter,
} from '../shared/data/catalog.ts'

export async function run() {
  const results = []
  const check = (name, cond) => {
    assert.ok(cond, name)
    results.push(name)
  }

  check(
    'filters include all/deals/coffee/food/shops/quests',
    MAP_FILTERS.map((f) => f.id).join(',') === 'all,deals,coffee,food,shops,quests',
  )
  check(
    'filter labels are Russian',
    MAP_FILTERS.map((f) => f.label).join(',') === 'Все,Скидки,Кофе,Еда,Магазины,Квесты',
  )

  const all = getPlacesByCategory('all')
  check('all filter returns catalog places', all.length === PLACES.length)
  check(
    'every place has photo and offer',
    all.every((p) => p.photoSrc && p.offerLabel),
  )

  const coffee = getPlacesByCategory('coffee')
  check(
    'coffee filter is bakery partner',
    coffee.map((p) => p.id).join(',') === PLACE_BAKERY_ID,
  )

  const food = getPlacesByCategory('food')
  check('food filter includes cafe', food.some((p) => p.id === PLACE_CAFE_ID))

  const museum = getPlaceById(PLACE_MUSEUM_ID)
  check('museum in catalog', !!museum)
  check(
    'museum visible in all filter',
    all.some((p) => p.id === PLACE_MUSEUM_ID),
  )
  check(
    'museum not in coffee filter',
    !coffee.some((p) => p.id === PLACE_MUSEUM_ID),
  )
  check(
    'museum detail action is family',
    getPlaceDetailAction(museum) === 'family',
  )

  const bakery = getPlaceById(PLACE_BAKERY_ID)
  check('bakery title', bakery?.title === 'Бодрый день')
  check('bakery district', bakery?.district === 'Квартал труда')
  check(
    'bakery detail action is coffee',
    getPlaceDetailAction(bakery) === 'coffee',
  )
  check(
    'cafe detail for discount place',
    getPlaceDetailAction(getPlaceById(PLACE_CAFE_ID)) === 'offer',
  )

  check(
    'shop filter excludes bakery',
    !placeMatchesFilter(bakery, 'shops'),
  )

  for (const place of PLACES) {
    check(
      `${place.id}: lng/lat order`,
      place.longitude > place.latitude,
    )
  }

  // Резервный список без ключа — те же ID, что фокус квеста
  const fallbackIds = getPlacesByCategory('all').map((p) => p.id)
  check('fallback list contains museum', fallbackIds.includes(PLACE_MUSEUM_ID))
  check('fallback list contains bakery', fallbackIds.includes(PLACE_BAKERY_ID))

  console.log(`verify-map-list: ${results.length} checks passed`)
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
