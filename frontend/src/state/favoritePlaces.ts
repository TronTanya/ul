/** Избранные партнёры — отдельно от прогресса кофе/квеста. */
export const FAVORITES_STORAGE_KEY = 'ulybka-family-favorites-v1'
export const FAVORITES_VERSION = 1 as const

type FavoritesState = {
  version: typeof FAVORITES_VERSION
  placeIds: string[]
}

const listeners = new Set<() => void>()

let state: FavoritesState = loadFavorites()

function emit() {
  for (const listener of listeners) listener()
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalize(raw: unknown): FavoritesState {
  if (!isObject(raw) || raw.version !== FAVORITES_VERSION) {
    return { version: FAVORITES_VERSION, placeIds: [] }
  }
  const placeIds = Array.isArray(raw.placeIds)
    ? raw.placeIds.filter((id): id is string => typeof id === 'string')
    : []
  return { version: FAVORITES_VERSION, placeIds: [...new Set(placeIds)] }
}

export function loadFavorites(): FavoritesState {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return { version: FAVORITES_VERSION, placeIds: [] }
    return normalize(JSON.parse(raw) as unknown)
  } catch {
    return { version: FAVORITES_VERSION, placeIds: [] }
  }
}

function persist(next: FavoritesState): void {
  state = next
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next))
  emit()
}

export function getFavoritePlaceIds(): readonly string[] {
  return state.placeIds
}

export function isPlaceFavorite(placeId: string): boolean {
  return state.placeIds.includes(placeId)
}

export function togglePlaceFavorite(placeId: string): boolean {
  const set = new Set(state.placeIds)
  if (set.has(placeId)) set.delete(placeId)
  else set.add(placeId)
  persist({ version: FAVORITES_VERSION, placeIds: [...set] })
  return set.has(placeId)
}

export function subscribeFavorites(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
