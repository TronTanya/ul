import type {
  Badge,
  City,
  CoffeeProgram,
  FamilyQuest,
  MapFilterId,
  Place,
  PlaceCategory,
} from './types'

/** Отдельный ключ сохранения — не пересекается с pet / adult прототипами. */
export const STORAGE_KEY = 'ulybka-family-progress-v1'

export const APP_NAME = 'Улыбка'

export const CITIES: readonly City[] = [
  {
    id: 'yakutsk',
    name: 'Якутск',
    center: [129.7326, 62.0278],
    availableInMvp: true,
  },
  {
    id: 'mirny',
    name: 'Мирный',
    center: [113.978, 62.541],
    availableInMvp: false,
  },
] as const

export const DEFAULT_CITY_ID = 'yakutsk'

export const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  cafe: 'Кафе',
  bakery: 'Кофейня',
  museum: 'Музей',
  shop: 'Магазин',
  theatre: 'Театр',
  park: 'Парк',
}

export const MAP_FILTERS: ReadonlyArray<{ id: MapFilterId; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'deals', label: 'Скидки' },
  { id: 'coffee', label: 'Кофе' },
  { id: 'food', label: 'Еда' },
  { id: 'shops', label: 'Магазины' },
  { id: 'quests', label: 'Квесты' },
]

export const PLACE_CAFE_ID = 'place-cafe-ulybka'
export const PLACE_BAKERY_ID = 'place-bakery-bodry'
export const PLACE_MUSEUM_ID = 'place-museum-history'
export const PLACE_SHOP_ID = 'place-shop-sever'
export const PLACE_THEATRE_ID = 'place-theatre-pushkin'
export const PLACE_PARK_ID = 'place-park-pkio'

/** Программы семейных квестов: места с такими программами — квестовые точки. */
export const FAMILY_QUEST_PROGRAMS = [
  'family-museum-quest',
  'family-theatre-quest',
  'family-park-quest',
] as const

export const BADGE_MUSEUM_TOGETHER_ID = 'badge-museum-together'
export const BADGE_FIRST_SIP_ID = 'badge-first-sip'
export const BADGE_DISTRICT_EXPERT_ID = 'badge-district-expert'
export const BADGE_WEEK_STREAK_ID = 'badge-week-streak'
/** Значки за совместные задания с ребёнком из «Улыбки Kids». */
export const BADGE_THEATRE_TOGETHER_ID = 'badge-theatre-together'
export const BADGE_PARK_TOGETHER_ID = 'badge-park-together'
export const BADGE_FAMILY_TEAM_ID = 'badge-family-team'
/** Значки за челленджи недели. */
export const BADGE_FAMILY_WEEK_ID = 'badge-family-week'
export const BADGE_CHALLENGER_ID = 'badge-challenger'
/** Порог уникальных мест для «Знатока района». */
export const DISTRICT_EXPERT_REQUIRED = 3

/** Единый каталог мест — все вкладки читают отсюда. */
export const PLACES: readonly Place[] = [
  {
    id: PLACE_CAFE_ID,
    title: 'Кафе «Северная улыбка»',
    category: 'cafe',
    district: 'Центр',
    address: 'ул. Ленина, 1, Якутск',
    cityId: 'yakutsk',
    longitude: 129.7326,
    latitude: 62.0278,
    photoSrc: '/places/cafe.svg',
    photoAlt: 'Кафе «Северная улыбка»',
    terminalStatus: 'available',
    programIds: ['discount-10'],
    offerLabel: '−10%',
    offerTerms:
      'Скидка 10% при оплате улыбкой. Погашение купона в этом MVP не подключено.',
    requiresSmilePayment: true,
    isDemo: false,
  },
  {
    id: PLACE_BAKERY_ID,
    title: 'Бодрый день',
    category: 'bakery',
    district: 'Квартал труда',
    address: 'ул. Труда, 1а, Якутск',
    cityId: 'yakutsk',
    longitude: 129.7279,
    latitude: 62.0351,
    photoSrc: '/places/bodry-day.jpg',
    photoAlt: 'Кофейня «Бодрый день» в Якутске',
    terminalStatus: 'available',
    programIds: ['coffee-stamps'],
    offerLabel: 'Седьмой кофе в подарок',
    offerTerms:
      'Седьмой кофе в подарок после шести подтверждённых покупок у партнёра «Бодрый день».',
    requiresSmilePayment: true,
    isDemo: false,
  },
  {
    id: PLACE_MUSEUM_ID,
    title: 'Музей истории Якутии',
    category: 'museum',
    district: 'Центр',
    address: 'пр. Ленина, 5/2, Якутск',
    cityId: 'yakutsk',
    longitude: 129.7358,
    latitude: 62.0271,
    photoSrc: '/places/museum.svg',
    photoAlt: 'Музей истории Якутии',
    terminalStatus: 'available',
    programIds: ['family-museum-quest'],
    offerLabel: 'Значок',
    offerTerms:
      'Семейный квест «Вместе в музей»: после подтверждения визита откроется значок.',
    requiresSmilePayment: false,
    isDemo: false,
  },
  {
    id: PLACE_SHOP_ID,
    title: 'Северная полка',
    category: 'shop',
    district: 'Центр',
    address: 'ул. Ярославского, 24, Якутск',
    cityId: 'yakutsk',
    longitude: 129.7288,
    latitude: 62.0304,
    photoSrc: '/places/shop.svg',
    photoAlt: 'Магазин «Северная полка»',
    terminalStatus: 'available',
    programIds: ['discount-10'],
    offerLabel: '−10%',
    offerTerms:
      'Скидка 10% при оплате улыбкой в магазине-партнёре. Погашение купона в этом MVP не подключено.',
    requiresSmilePayment: true,
    isDemo: false,
  },
  {
    id: PLACE_THEATRE_ID,
    title: 'Русский драматический театр им. А. С. Пушкина',
    category: 'theatre',
    district: 'Центр',
    address: 'пр. Ленина, 21, Якутск',
    cityId: 'yakutsk',
    longitude: 129.73546,
    latitude: 62.02848,
    photoSrc: '/places/theatre.svg',
    photoAlt: 'Театр им. Пушкина',
    terminalStatus: 'available',
    programIds: ['family-theatre-quest'],
    offerLabel: 'Квест',
    offerTerms:
      'Семейный квест «Вместе в театр»: сходите на спектакль вдвоём с ребёнком, каждый отмечает свою часть в приложении.',
    requiresSmilePayment: false,
    isDemo: false,
  },
  {
    id: PLACE_PARK_ID,
    title: 'Парк культуры и отдыха',
    category: 'park',
    district: 'Центр',
    address: 'ул. Лермонтова, 64/2, Якутск',
    cityId: 'yakutsk',
    longitude: 129.71334,
    latitude: 62.03513,
    photoSrc: '/places/park.svg',
    photoAlt: 'Парк культуры и отдыха',
    terminalStatus: 'available',
    programIds: ['family-park-quest'],
    offerLabel: 'Квест',
    offerTerms:
      'Семейный квест «Вместе в парк»: прогуляйтесь вместе и найдите три разных дерева — бонусы получит ребёнок.',
    requiresSmilePayment: false,
    isDemo: false,
  },
] as const

export const COFFEE_PROGRAM: CoffeeProgram = {
  id: 'coffee-stamps',
  placeId: PLACE_BAKERY_ID,
  title: 'Мой кофе',
  ruleLabel: 'Седьмой кофе в подарок',
  stampsRequired: 6,
  couponTitle: 'Седьмой кофе в подарок',
}

export const FAMILY_QUEST: FamilyQuest = {
  id: 'family-museum-quest',
  placeId: PLACE_MUSEUM_ID,
  title: 'Вместе в музей',
  description:
    'Семейный поход в музей. После подтверждения визита откроется значок.',
  badgeId: BADGE_MUSEUM_TOGETHER_ID,
  participantRoles: ['Взрослый', 'Ребёнок'],
}

/** Порядок как в макете «Значки Якутска». */
export const BADGES: readonly Badge[] = [
  {
    id: BADGE_FIRST_SIP_ID,
    title: 'Первый глоток',
    condition:
      'Первая подходящая подтверждённая оплата кофе, которая даёт отметку в программе «Мой кофе».',
    questId: null,
    imageSrc: '/badges/first-sip.svg',
  },
  {
    id: BADGE_DISTRICT_EXPERT_ID,
    title: 'Знаток района',
    condition:
      'Подтверждённые визиты или подходящие одобренные покупки в трёх разных местах каталога Якутска.',
    questId: null,
    imageSrc: '/badges/district-expert.svg',
  },
  {
    id: BADGE_MUSEUM_TOGETHER_ID,
    title: 'Вместе в музей',
    condition:
      'Успешное подтверждение визита в семейном квесте «Вместе в музей».',
    questId: 'family-museum-quest',
    imageSrc: '/badges/museum-together.svg',
  },
  {
    id: BADGE_WEEK_STREAK_ID,
    title: 'Неделя улыбок',
    condition:
      'Оплачивайте улыбкой у партнёров 7 дней подряд — хотя бы одна оплата в день.',
    questId: null,
    imageSrc: '/badges/week-streak.svg',
  },
  {
    id: BADGE_THEATRE_TOGETHER_ID,
    title: 'Вместе в театр',
    condition:
      'Совместное задание «Вместе в театр» с ребёнком в «Улыбке Kids»: каждый отметил свою часть.',
    questId: null,
    imageSrc: '/badges/theatre-together.svg',
  },
  {
    id: BADGE_PARK_TOGETHER_ID,
    title: 'Вместе в парк',
    condition:
      'Совместное задание «Вместе в парк» с ребёнком в «Улыбке Kids»: каждый отметил свою часть.',
    questId: null,
    imageSrc: '/badges/park-together.svg',
  },
  {
    id: BADGE_FAMILY_TEAM_ID,
    title: 'Семейная команда',
    condition:
      'Первое выполненное совместное задание с ребёнком в «Улыбке Kids».',
    questId: null,
    imageSrc: '/badges/family-team.svg',
  },
  {
    id: BADGE_FAMILY_WEEK_ID,
    title: 'Неделя вместе',
    condition:
      'Челлендж недели: 2 совместных задания с ребёнком в «Улыбке Kids» за одну неделю.',
    questId: null,
    imageSrc: '/badges/family-week.svg',
  },
  {
    id: BADGE_CHALLENGER_ID,
    title: 'Челленджер недели',
    condition: 'Все челленджи одной недели выполнены.',
    questId: null,
    imageSrc: '/badges/challenger.svg',
  },
] as const

/** Значок за совместное задание «Улыбки Kids» (по шаблону задания). */
export const SHARED_QUEST_BADGE: Readonly<Record<string, string>> = {
  'museum-together': BADGE_MUSEUM_TOGETHER_ID,
  'theatre-together': BADGE_THEATRE_TOGETHER_ID,
  'park-together': BADGE_PARK_TOGETHER_ID,
}

/** Значки, которые выдаются за совместные задания с ребёнком. */
export const SHARED_QUEST_BADGE_IDS: readonly string[] = [
  BADGE_THEATRE_TOGETHER_ID,
  BADGE_PARK_TOGETHER_ID,
  BADGE_FAMILY_TEAM_ID,
]

export function getCityById(cityId: string): City | undefined {
  return CITIES.find((city) => city.id === cityId)
}

export function getPlaceById(placeId: string): Place | undefined {
  return PLACES.find((place) => place.id === placeId)
}

export function placeMatchesFilter(
  place: Place,
  filter: MapFilterId,
): boolean {
  if (filter === 'all') return true
  if (filter === 'coffee') return place.category === 'bakery'
  if (filter === 'food') return place.category === 'cafe'
  if (filter === 'shops') return place.category === 'shop'
  if (filter === 'quests') return isQuestPlace(place)
  if (filter === 'deals') return isDiscountPlace(place)
  return false
}

/** Расстояние по дуге большого круга, метры. */
export function distanceMeters(
  fromLng: number,
  fromLat: number,
  toLng: number,
  toLat: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const r = 6_371_000
  const dLat = toRad(toLat - fromLat)
  const dLng = toRad(toLng - fromLng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) *
      Math.cos(toRad(toLat)) *
      Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)))
}

export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${Math.max(1, Math.round(meters))} м`
  const km = meters / 1000
  const rounded = km >= 10 ? Math.round(km) : Math.round(km * 10) / 10
  return `${String(rounded).replace('.', ',')} км`
}

export function openPartnerRoute(place: Place): void {
  const url = `https://2gis.ru/yakutsk/directions/tab/pedestrian/points/|${place.longitude},${place.latitude}`
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function getPlacesByCategory(filter: MapFilterId): Place[] {
  return PLACES.filter((place) => placeMatchesFilter(place, filter))
}

export function getPlaceForProgram(
  programId: Place['programIds'][number],
): Place | undefined {
  return PLACES.find((place) => place.programIds.includes(programId))
}

export function getBadgeById(badgeId: string): Badge | undefined {
  return BADGES.find((badge) => badge.id === badgeId)
}

export function toMapGlLngLat(place: Place): [number, number] {
  return [place.longitude, place.latitude]
}

/** Партнёр со скидкой при оплате улыбкой. */
export function isDiscountPlace(place: Place): boolean {
  return place.programIds.includes('discount-10')
}

/** Место, где проходит семейный квест (музей, театр, парк). */
export function isQuestPlace(place: Place): boolean {
  return place.programIds.some((id) =>
    (FAMILY_QUEST_PROGRAMS as readonly string[]).includes(id),
  )
}

export function getPlaceDetailAction(
  place: Place,
): 'coffee' | 'family' | 'offer' {
  if (place.programIds.includes('coffee-stamps')) return 'coffee'
  if (isQuestPlace(place)) return 'family'
  return 'offer'
}
