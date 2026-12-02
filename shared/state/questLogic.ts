import {
  BADGE_MUSEUM_TOGETHER_ID,
  FAMILY_QUEST,
  PLACE_MUSEUM_ID,
} from '../data/catalog'
import { QUEST_DEMO_MEMBERS } from '../data/family'
import {
  creditDistrictVenue,
  formatDistrictCreditNote,
} from './districtLogic'
import { areRequiredQuestMembers } from './questVisitSelection'
import type {
  AppProgress,
  FamilyQuestProgress,
  FamilyVisitEvent,
  QuestMutationResult,
} from './progressTypes'

/** Стабильный ID события экрана квеста — повтор не создаёт второй значок. */
export const DEMO_MUSEUM_VISIT_EVENT_ID = 'demo-visit-family-museum-quest'

export function createInitialQuestProgress(): FamilyQuestProgress {
  return {
    questId: 'family-museum-quest',
    status: 'available',
    startedAt: null,
    completedAt: null,
    completionEventId: null,
    participantIds: [],
  }
}

function cloneProgress(state: AppProgress): AppProgress {
  return structuredClone(state)
}

function hasProcessed(state: AppProgress, eventId: string): boolean {
  return state.processedEventIds.includes(eventId)
}

function markProcessed(state: AppProgress, eventId: string): void {
  if (!state.processedEventIds.includes(eventId)) {
    state.processedEventIds.push(eventId)
  }
}

export function hasBadge(state: AppProgress, badgeId: string): boolean {
  return state.badges.some((badge) => badge.badgeId === badgeId)
}

export function getQuestStatusLabel(status: FamilyQuestProgress['status']): string {
  if (status === 'available') return 'Доступен'
  if (status === 'in_progress') return 'В процессе'
  return 'Завершён'
}

function countMuseumBadges(state: AppProgress): number {
  return state.badges.filter(
    (badge) =>
      badge.badgeId === BADGE_MUSEUM_TOGETHER_ID &&
      badge.questId === 'family-museum-quest',
  ).length
}

/** «Начать квест» → статус «В процессе». */
export function startFamilyQuest(input: AppProgress): QuestMutationResult {
  const state = cloneProgress(input)

  if (state.quest.status === 'completed' || hasBadge(state, BADGE_MUSEUM_TOGETHER_ID)) {
    return {
      state,
      changed: false,
      completed: true,
      message: 'Квест уже завершён — значок получен.',
    }
  }

  if (state.quest.status === 'in_progress') {
    return {
      state,
      changed: false,
      message: 'Квест уже начат. Подтвердите визит в музее.',
    }
  }

  state.quest.status = 'in_progress'
  state.quest.startedAt = new Date().toISOString()

  return {
    state,
    changed: true,
    message: `Квест «${FAMILY_QUEST.title}» начат. Статус: в процессе.`,
  }
}

/**
 * Подтверждение семейного визита.
 * Первый approved визит после старта атомарно завершает квест и выдаёт значок.
 */
export function applyFamilyVisit(
  input: AppProgress,
  event: FamilyVisitEvent,
): QuestMutationResult {
  const state = cloneProgress(input)

  if (hasProcessed(state, event.eventId)) {
    return {
      state,
      changed: false,
      completed: hasBadge(state, BADGE_MUSEUM_TOGETHER_ID),
      message: 'Это событие визита уже обработано.',
    }
  }

  markProcessed(state, event.eventId)

  if (event.outcome === 'declined') {
    return {
      state,
      changed: true,
      message: 'Визит отклонён. Значок не выдан.',
    }
  }

  if (event.outcome === 'canceled') {
    return {
      state,
      changed: true,
      message: 'Подтверждение отменено. Значок не выдан.',
    }
  }

  if (event.questId && event.questId !== FAMILY_QUEST.id) {
    return {
      state,
      changed: true,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  if (event.placeId !== PLACE_MUSEUM_ID) {
    return {
      state,
      changed: true,
      message: 'Нужен визит в музей квеста. Значок не выдан.',
    }
  }

  if (
    event.participantIds &&
    !areRequiredQuestMembers(event.participantIds)
  ) {
    return {
      state,
      changed: true,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  if (state.quest.status !== 'in_progress') {
    return {
      state,
      changed: true,
      message:
        state.quest.status === 'completed'
          ? 'Квест уже завершён.'
          : 'Сначала нажмите «Начать квест».',
    }
  }

  if (hasBadge(state, BADGE_MUSEUM_TOGETHER_ID)) {
    state.quest.status = 'completed'
    state.quest.completedAt = state.quest.completedAt ?? event.at
    if (
      event.participantIds &&
      state.quest.participantIds.length === 0
    ) {
      state.quest.participantIds = [...event.participantIds]
    }
    const district = creditDistrictVenue(
      state,
      event.placeId,
      event.eventId,
      event.at,
    )
    return {
      state,
      changed: true,
      completed: true,
      message: `Значок уже получен — повторный визит ничего не добавляет.${formatDistrictCreditNote(district)}`,
    }
  }

  // Завершение квеста и выдача значка — одно обновление.
  state.quest.status = 'completed'
  state.quest.completedAt = event.at
  state.quest.completionEventId = event.eventId
  state.quest.participantIds = event.participantIds
    ? [...event.participantIds]
    : [...QUEST_DEMO_MEMBERS]
  state.badges = [
    {
      badgeId: BADGE_MUSEUM_TOGETHER_ID,
      earnedAt: event.at,
      questId: 'family-museum-quest',
      eventId: event.eventId,
    },
    ...state.badges,
  ]
  const district = creditDistrictVenue(
    state,
    event.placeId,
    event.eventId,
    event.at,
  )

  return {
    state,
    changed: true,
    completed: true,
    message: `Квест завершён! Открыт значок «Вместе в музей».${formatDistrictCreditNote(district)}`,
  }
}

export type CompleteDemoMuseumVisitInput = {
  eventId?: string
  placeId: string
  questId: string
  participantIds: readonly string[]
  at?: string
}

/**
 * Подтверждение с экрана квеста: валидация → старт при необходимости →
 * визит и значок в одном обновлении состояния.
 */
export function completeDemoMuseumVisit(
  input: AppProgress,
  params: CompleteDemoMuseumVisitInput,
): QuestMutationResult {
  const state = cloneProgress(input)
  const eventId = params.eventId?.trim() || DEMO_MUSEUM_VISIT_EVENT_ID
  const at = params.at ?? new Date().toISOString()

  if (params.questId !== FAMILY_QUEST.id) {
    return {
      state,
      changed: false,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  if (params.placeId !== PLACE_MUSEUM_ID) {
    return {
      state,
      changed: false,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  if (!areRequiredQuestMembers(params.participantIds)) {
    return {
      state,
      changed: false,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  if (hasProcessed(state, eventId) || hasBadge(state, BADGE_MUSEUM_TOGETHER_ID)) {
    if (hasBadge(state, BADGE_MUSEUM_TOGETHER_ID)) {
      state.quest.status = 'completed'
      state.quest.completedAt = state.quest.completedAt ?? at
      state.quest.completionEventId =
        state.quest.completionEventId ?? eventId
      if (state.quest.participantIds.length === 0) {
        state.quest.participantIds = [...params.participantIds]
      }
      markProcessed(state, eventId)
      const changed =
        JSON.stringify(state.quest) !== JSON.stringify(input.quest) ||
        state.processedEventIds.length !== input.processedEventIds.length
      return {
        state,
        changed,
        completed: true,
        message: 'Квест уже завершён — значок получен.',
      }
    }
    return {
      state,
      changed: false,
      message: 'Это событие визита уже обработано.',
    }
  }

  if (state.quest.status === 'available') {
    state.quest.status = 'in_progress'
    state.quest.startedAt = at
  }

  if (state.quest.status !== 'in_progress') {
    return {
      state,
      changed: false,
      error: true,
      message: 'Не удалось отметить визит',
    }
  }

  markProcessed(state, eventId)
  state.quest.status = 'completed'
  state.quest.completedAt = at
  state.quest.completionEventId = eventId
  state.quest.participantIds = [...params.participantIds]

  if (countMuseumBadges(state) === 0) {
    state.badges = [
      {
        badgeId: BADGE_MUSEUM_TOGETHER_ID,
        earnedAt: at,
        questId: 'family-museum-quest',
        eventId,
      },
      ...state.badges,
    ]
  }

  const district = creditDistrictVenue(state, params.placeId, eventId, at)

  return {
    state,
    changed: true,
    completed: true,
    message: `Квест завершён! Открыт значок «Вместе в музей».${formatDistrictCreditNote(district)}`,
  }
}
