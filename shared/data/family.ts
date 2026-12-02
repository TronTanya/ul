import {
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
  PLACE_SHOP_ID,
} from './catalog'

export type FamilyParticipantRole = 'Ребёнок' | 'Взрослый'

export type DemoParticipant = {
  id: string
  name: string
  role: FamilyParticipantRole
  ageYears?: number
  avatarSrc: string
  avatarAlt: string
  /** Краткое описание для карточки участника. */
  bio: string
}

/** Взрослый для квеста «Вместе в музей» (не в списке детей семьи) — Анна, владелец Сбер ID. */
export const ALINA_ID = 'participant-adult'

export const NELLI_ID = 'participant-member'
export const ARTEM_ID = 'participant-artem'
export const MIRA_ID = 'participant-mira'

/** Дети в разделе «Семья». */
export const FAMILY_CHILDREN: readonly DemoParticipant[] = [
  {
    id: NELLI_ID,
    name: 'Нелли',
    role: 'Ребёнок',
    ageYears: 9,
    avatarSrc: '/places/nelli.svg',
    avatarAlt: 'Аватар Нелли',
    bio: 'Любит кофейни и прогулки по центру.',
  },
  {
    id: ARTEM_ID,
    name: 'Артём',
    role: 'Ребёнок',
    ageYears: 11,
    avatarSrc: '/places/artem.svg',
    avatarAlt: 'Аватар Артёма',
    bio: 'Часто бывает у музея и в кафе после школы.',
  },
  {
    id: MIRA_ID,
    name: 'Мира',
    role: 'Ребёнок',
    ageYears: 7,
    avatarSrc: '/places/mira.svg',
    avatarAlt: 'Аватар Миры',
    bio: 'Ходит в «Бодрый день» с родителями.',
  },
] as const

const ALINA: DemoParticipant = {
  id: ALINA_ID,
  name: 'Анна',
  role: 'Взрослый',
  avatarSrc: '/places/alina.svg',
  avatarAlt: 'Аватар участника Анна',
  bio: 'Взрослый участник семьи. Управляет настройками доступа.',
}

/** Все участники приложения (дети + взрослый для квеста). */
export const DEMO_PARTICIPANTS: readonly DemoParticipant[] = [
  ...FAMILY_CHILDREN,
  ALINA,
] as const

/** Взрослый, без которого семейный квест не засчитывается. */
export const QUEST_ADULT_ID = ALINA_ID

/** Дети, любой из которых может пойти в музей со взрослым. */
export const QUEST_CHILD_IDS: readonly string[] = FAMILY_CHILDREN.map(
  (child) => child.id,
)

/** Все, кого можно выбрать на экране квеста: взрослый и дети. */
export const QUEST_CANDIDATE_MEMBERS: readonly string[] = [
  QUEST_ADULT_ID,
  ...QUEST_CHILD_IDS,
]

/** Демо-состав по умолчанию (для старых сохранений без участников). */
export const QUEST_DEMO_MEMBERS = [ALINA_ID, NELLI_ID] as const

export const QUEST_STATUS_LABEL = {
  available: 'Доступен',
  in_progress: 'В процессе',
  completed: 'Завершён',
} as const

export type DemoPhoneSnapshot = {
  participantId: string
  longitude: number
  latitude: number
  accuracyM: number
  /** ISO время снимка. */
  capturedAt: string
  /** Ближайший партнёр на мини-карте (зелёная метка). */
  nearbyPlaceId: string
}

export type DemoPurchaseRecord = {
  id: string
  participantId: string
  placeId: string
  placeTitle: string
  /** Сумма в копейках. */
  amountKopecks: number
  /** ISO время успешной операции. */
  paidAt: string
  status: 'approved'
}

export type FamilyNotification = {
  id: string
  title: string
  body: string
  createdAt: string
  isDemo: true
}

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60 * 1000).toISOString()
}

function todayAt(hours: number, minutes: number): string {
  const d = new Date()
  d.setHours(hours, minutes, 0, 0)
  return d.toISOString()
}

/** Стартовые снимки телефонов детей. */
export const CHILD_PHONE_SEEDS: readonly DemoPhoneSnapshot[] = [
  {
    participantId: NELLI_ID,
    longitude: 129.7302,
    latitude: 62.0314,
    accuracyM: 45,
    capturedAt: minutesAgo(7),
    nearbyPlaceId: PLACE_MUSEUM_ID,
  },
  {
    participantId: ARTEM_ID,
    longitude: 129.7368,
    latitude: 62.0278,
    accuracyM: 38,
    capturedAt: minutesAgo(3),
    nearbyPlaceId: PLACE_CAFE_ID,
  },
  {
    participantId: MIRA_ID,
    longitude: 129.7274,
    latitude: 62.0341,
    accuracyM: 52,
    capturedAt: minutesAgo(14),
    nearbyPlaceId: PLACE_BAKERY_ID,
  },
] as const

/** Стартовые покупки детей. */
export const CHILD_PURCHASE_SEEDS: readonly DemoPurchaseRecord[] = [
  {
    id: 'purchase-nelli-bodry-1',
    participantId: NELLI_ID,
    placeId: PLACE_BAKERY_ID,
    placeTitle: 'Бодрый день',
    amountKopecks: 21000,
    paidAt: todayAt(14, 32),
    status: 'approved',
  },
  {
    id: 'purchase-artem-cafe-1',
    participantId: ARTEM_ID,
    placeId: PLACE_CAFE_ID,
    placeTitle: 'Кафе «Северная улыбка»',
    amountKopecks: 34000,
    paidAt: todayAt(13, 10),
    status: 'approved',
  },
  {
    id: 'purchase-artem-shop-1',
    participantId: ARTEM_ID,
    placeId: PLACE_SHOP_ID,
    placeTitle: 'Северная полка',
    amountKopecks: 89000,
    paidAt: todayAt(11, 45),
    status: 'approved',
  },
  {
    id: 'purchase-mira-bodry-1',
    participantId: MIRA_ID,
    placeId: PLACE_BAKERY_ID,
    placeTitle: 'Бодрый день',
    amountKopecks: 18000,
    paidAt: todayAt(12, 5),
    status: 'approved',
  },
] as const

/** @deprecated используйте CHILD_PHONE_SEEDS */
export const DEMO_NELLI_SNAPSHOT: DemoPhoneSnapshot =
  CHILD_PHONE_SEEDS[0] as DemoPhoneSnapshot

/** @deprecated используйте CHILD_PURCHASE_SEEDS */
export const DEMO_NELLI_PURCHASE: DemoPurchaseRecord =
  CHILD_PURCHASE_SEEDS[0] as DemoPurchaseRecord

/** В MVP уведомления по умолчанию пустые. */
export const DEMO_FAMILY_NOTIFICATIONS: readonly FamilyNotification[] = []

export function getParticipantById(
  id: string,
): DemoParticipant | undefined {
  return DEMO_PARTICIPANTS.find((person) => person.id === id)
}

export function getFamilyChildById(
  id: string,
): DemoParticipant | undefined {
  return FAMILY_CHILDREN.find((person) => person.id === id)
}

export function formatChildAge(ageYears: number | undefined): string | null {
  if (ageYears == null) return null
  const mod10 = ageYears % 10
  const mod100 = ageYears % 100
  if (mod10 === 1 && mod100 !== 11) return `${ageYears} год`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${ageYears} года`
  }
  return `${ageYears} лет`
}

export function formatRubFromKopecks(kopecks: number): string {
  const rub = kopecks / 100
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  }).format(rub)
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRelativeMinutes(iso: string, now = Date.now()): string {
  const diffMs = Math.max(0, now - new Date(iso).getTime())
  const mins = Math.round(diffMs / 60000)
  if (mins <= 0) return 'Обновлено только что'
  if (mins === 1) return 'Обновлено 1 мин назад'
  if (mins < 60) return `Обновлено ${mins} мин назад`
  const hours = Math.round(mins / 60)
  if (hours === 1) return 'Обновлено 1 ч назад'
  return `Обновлено ${hours} ч назад`
}

/**
 * Ребёнок из семьи в Сбер ID, который пользуется «Улыбкой Kids».
 * Вход через Сбер ID имитирован: после входа взрослого Алина сразу
 * видна в семье, а общие квесты идут через сервер «Улыбки Kids».
 */
export const KIDS_APP_CHILD = {
  name: 'Алина',
  ageYears: 14,
  avatarSrc: '/places/alina-kid.svg',
} as const
