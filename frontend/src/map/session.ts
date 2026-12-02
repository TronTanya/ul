import type { MapFilterId, MapViewMode } from '@shared/data/types'
import type { CameraState } from './useMapGl'

/** Сессионное состояние карты — переживает уход на «Мой кофе» / «Семью». */
type MapSession = {
  filter: MapFilterId
  viewMode: MapViewMode
  selectedPlaceId: string | null
  camera: CameraState | null
  pendingFocusPlaceId: string | null
  /** Инкремент при каждом requestMapFocus — MapScreen реагирует, даже если уже открыт. */
  focusNonce: number
}

let session: MapSession = {
  filter: 'all',
  viewMode: 'map',
  selectedPlaceId: null,
  camera: null,
  pendingFocusPlaceId: null,
  focusNonce: 0,
}

export function getMapSession(): MapSession {
  return session
}

export function patchMapSession(patch: Partial<MapSession>): void {
  session = { ...session, ...patch }
}

export function requestMapFocus(placeId: string): void {
  session = {
    ...session,
    pendingFocusPlaceId: placeId,
    selectedPlaceId: placeId,
    focusNonce: session.focusNonce + 1,
  }
}
