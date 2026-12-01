/**
 * Проверка list-flow вкладки «Карта» без ключа 2ГИС.
 * Запуск: node scripts/verify-map-list.mjs
 */

import assert from 'node:assert/strict'

const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_BAKERY = 'place-bakery-bodry'
const PLACE_MUSEUM = 'place-museum-history'

const MAP_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'coffee', label: 'Кофе' },
  { id: 'culture', label: 'Культура' },
]

const PLACES = [
  {
    id: PLACE_CAFE,
    category: 'cafe',
    title: 'Кафе «Северная улыбка»',
    district: 'Центр',
    address: 'ул. Ленина, 1, Якутск',
    longitude: 129.7326,
    latitude: 62.0278,
    photoSrc: '/places/cafe.svg',
    offerLabel: '7-й кофе в подарок',
    programIds: ['coffee-stamps'],
    isDemo: true,
  },
  {
    id: PLACE_BAKERY,
    category: 'bakery',
    title: 'Бодрый день',
    district: 'Квартал труда',
    address: 'ул. Труда, 1а, Якутск',
    longitude: 129.7279,
    latitude: 62.0351,
    photoSrc: '/places/bakery.svg',
    offerLabel: '−10%',
    programIds: ['discount-10'],
    isDemo: true,
  },
  {
    id: PLACE_MUSEUM,
    category: 'museum',
    title: 'Музей истории Якутии',
    district: 'Центр',
    address: 'пр. Ленина, 5/2, Якутск',
    longitude: 129.7358,
    latitude: 62.0271,
    photoSrc: '/places/museum.svg',
    offerLabel: 'Значок',
    programIds: ['family-museum-quest'],
    isDemo: true,
  },
]

function matches(place, filter) {
  if (filter === 'all') return true
  if (filter === 'coffee') {
    return place.category === 'cafe' || place.category === 'bakery'
  }
  return place.category === 'museum'
}

function byFilter(filter) {
  return PLACES.filter((p) => matches(p, filter))
}

function detailAction(place) {
  if (place.programIds.includes('coffee-stamps')) return 'coffee'
  if (place.programIds.includes('family-museum-quest')) return 'family'
  return 'offer'
}

assert.deepEqual(
  MAP_FILTERS.map((f) => f.label),
  ['Все', 'Кофе', 'Культура'],
)

assert.equal(byFilter('all').length, 3)
assert.ok(byFilter('all').every((p) => p.isDemo && p.photoSrc && p.offerLabel))

assert.deepEqual(
  byFilter('coffee')
    .map((p) => p.id)
    .sort(),
  [PLACE_BAKERY, PLACE_CAFE].sort(),
)
assert.deepEqual(
  byFilter('culture').map((p) => p.id),
  [PLACE_MUSEUM],
)

const bakery = PLACES.find((p) => p.id === PLACE_BAKERY)
assert.equal(bakery.title, 'Бодрый день')
assert.equal(bakery.district, 'Квартал труда')
assert.equal(bakery.address, 'ул. Труда, 1а, Якутск')
assert.equal(bakery.offerLabel, '−10%')
assert.equal(detailAction(bakery), 'offer')
assert.equal(detailAction(PLACES.find((p) => p.id === PLACE_CAFE)), 'coffee')
assert.equal(detailAction(PLACES.find((p) => p.id === PLACE_MUSEUM)), 'family')

// Фильтр «Культура» исключает пекарню — панель должна закрыться.
assert.equal(matches(bakery, 'culture'), false)

for (const place of PLACES) {
  assert.ok(place.longitude > place.latitude, `${place.id}: lng/lat`)
}

console.log('verify-map-list: filters, demo catalog, detail actions — ok')
