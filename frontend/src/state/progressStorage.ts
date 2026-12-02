import { STORAGE_KEY } from '@shared/data/catalog'
import { createInitialProgress } from '@shared/state/coffeeLogic'
import type { AppProgress } from '@shared/state/progressTypes'
import { normalizeProgress } from '@shared/state/progressNormalize'

export { normalizeProgress }

export function loadProgress(): AppProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialProgress()
    const parsed: unknown = JSON.parse(raw)
    return normalizeProgress(parsed) ?? createInitialProgress()
  } catch {
    return createInitialProgress()
  }
}

export function saveProgress(state: AppProgress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearProgressStorage(): void {
  localStorage.removeItem(STORAGE_KEY)
}
