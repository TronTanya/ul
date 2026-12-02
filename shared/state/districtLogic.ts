import {
  BADGE_DISTRICT_EXPERT_ID,
  DISTRICT_EXPERT_REQUIRED,
  PLACE_BAKERY_ID,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
} from '../data/catalog'
import type { AppProgress, DistrictProgress, EarnedBadge } from './progressTypes'

function hasBadge(state: AppProgress, badgeId: string): boolean {
  return state.badges.some((badge) => badge.badgeId === badgeId)
}

/** Три точки каталога Якутска для «Знатока района». */
export const DISTRICT_ELIGIBLE_PLACE_IDS = [
  PLACE_CAFE_ID,
  PLACE_BAKERY_ID,
  PLACE_MUSEUM_ID,
] as const

export function createInitialDistrictProgress(): DistrictProgress {
  return {
    visitedPlaceIds: [],
    creditEventIds: [],
  }
}

export function isDistrictEligiblePlace(placeId: string): boolean {
  return (DISTRICT_ELIGIBLE_PLACE_IDS as readonly string[]).includes(placeId)
}

export function getDistrictVisitedCount(state: AppProgress): number {
  return state.district.visitedPlaceIds.length
}

export function getDistrictProgressLabel(state: AppProgress): string {
  return `Посещено ${getDistrictVisitedCount(state)} из ${DISTRICT_EXPERT_REQUIRED}`
}

export type DistrictCreditResult = {
  /** Место впервые добавлено в прогресс. */
  placeAdded: boolean
  /** Значок только что открыт. */
  unlocked: boolean
  visited: number
}

/**
 * Учитывает подтверждённое событие в уникальном месте.
 * Дедуп по ID события и по ID места. При достижении порога
 * разблокировка значка — в том же обновлении состояния.
 */
export function creditDistrictVenue(
  state: AppProgress,
  placeId: string,
  eventId: string,
  at: string,
): DistrictCreditResult {
  const visited = () => state.district.visitedPlaceIds.length

  if (!isDistrictEligiblePlace(placeId)) {
    return { placeAdded: false, unlocked: false, visited: visited() }
  }

  if (state.district.creditEventIds.includes(eventId)) {
    return { placeAdded: false, unlocked: false, visited: visited() }
  }

  state.district.creditEventIds.push(eventId)

  let placeAdded = false
  if (!state.district.visitedPlaceIds.includes(placeId)) {
    state.district.visitedPlaceIds.push(placeId)
    placeAdded = true
  }

  let unlocked = false
  if (
    state.district.visitedPlaceIds.length >= DISTRICT_EXPERT_REQUIRED &&
    !hasBadge(state, BADGE_DISTRICT_EXPERT_ID)
  ) {
    const badge: EarnedBadge = {
      badgeId: BADGE_DISTRICT_EXPERT_ID,
      earnedAt: at,
      questId: null,
      eventId,
    }
    state.badges = [badge, ...state.badges]
    unlocked = true
  }

  return {
    placeAdded,
    unlocked,
    visited: visited(),
  }
}

export function formatDistrictCreditNote(
  result: DistrictCreditResult,
): string {
  if (result.unlocked) {
    return ' Значок «Знаток района» получен.'
  }
  if (result.placeAdded) {
    return ` Место учтено для «Знатока района»: ${result.visited} из ${DISTRICT_EXPERT_REQUIRED}.`
  }
  return ''
}
