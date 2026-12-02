/** Категории партнёрских точек на карте. */
export type PlaceCategory = 'cafe' | 'bakery' | 'museum' | 'shop' | 'theatre' | 'park'

export type TerminalStatus = 'available' | 'unavailable' | 'maintenance'

/** Программы, доступные у места. */
export type ProgramId =
  | 'coffee-stamps'
  | 'family-museum-quest'
  | 'discount-10'
  /** Семейные квесты с «Улыбкой Kids» (сервер семьи). */
  | 'family-theatre-quest'
  | 'family-park-quest'

export type Place = {
  id: string
  title: string
  category: PlaceCategory
  /** Район для карточки места. */
  district: string
  address: string
  cityId: string
  /** Долгота — порядок MapGL: [longitude, latitude]. */
  longitude: number
  /** Широта. */
  latitude: number
  /** Фото для нижней панели (локальный SVG). */
  photoSrc: string
  photoAlt: string
  terminalStatus: TerminalStatus
  programIds: readonly ProgramId[]
  /** Короткая подпись метки, например «−10%». */
  offerLabel: string
  /** Условия предложения на карточке. */
  offerTerms: string
  /** Отдельное поле: нужна ли оплата улыбкой. */
  requiresSmilePayment: boolean
  isDemo: boolean
}

export type CoffeeProgram = {
  id: 'coffee-stamps'
  placeId: string
  title: string
  ruleLabel: string
  stampsRequired: number
  couponTitle: string
}

export type QuestStatus = 'available' | 'in_progress' | 'completed'

export type FamilyQuest = {
  id: 'family-museum-quest'
  placeId: string
  title: string
  description: string
  badgeId: string
  participantRoles: readonly string[]
}

export type Badge = {
  id: string
  title: string
  condition: string
  questId: FamilyQuest['id'] | null
  /** Опциональная иллюстрация значка. */
  imageSrc?: string
}

export type City = {
  id: string
  name: string
  /** Центр камеры [longitude, latitude]. */
  center: readonly [number, number]
  availableInMvp: boolean
}

/** Фильтры вкладки «Карта»: Кофе / Еда / Магазины. */
export type MapFilterId = 'all' | 'deals' | 'coffee' | 'food' | 'shops' | 'quests'

export type UserFix = {
  longitude: number
  latitude: number
  accuracyM: number
  at: number
}

export type GeoErrorKind =
  | 'denied'
  | 'unavailable'
  | 'timeout'
  | 'weak'
  | 'unsupported'

export type MapViewMode = 'map' | 'list'
