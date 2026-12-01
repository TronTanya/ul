const AUTH_STORAGE_KEY = 'ulybka-sber-id-auth-v1'

export type SberProfile = {
  fullName: string
  shortName: string
  city: string
  photoUrl: string
}

export const SBER_PROFILE: SberProfile = {
  fullName: 'Анна Иванова',
  shortName: 'Анна',
  city: 'Якутск',
  photoUrl: '/images/anna-profile.jpg',
}

type StoredAuth = {
  authenticated: boolean
}

export function loadAuthenticated(): boolean {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as StoredAuth
    return parsed.authenticated === true
  } catch {
    return false
  }
}

export function saveAuthenticated(authenticated: boolean): void {
  const payload: StoredAuth = { authenticated }
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload))
}
