export type TabId = 'home' | 'map' | 'collection' | 'profile'

export type TabDef = {
  id: TabId
  label: string
}

export const TABS: readonly TabDef[] = [
  { id: 'home', label: 'Главная' },
  { id: 'map', label: 'Карта' },
  { id: 'collection', label: 'Награды' },
  { id: 'profile', label: 'Профиль' },
] as const

export const DEFAULT_TAB: TabId = 'home'
