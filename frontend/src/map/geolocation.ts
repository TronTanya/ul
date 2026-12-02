import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'
import type { GeoErrorKind, UserFix } from '@shared/data/types'

const WEAK_ACCURACY_M = 250

function mapBrowserError(err: GeolocationPositionError): GeoErrorKind {
  if (err.code === err.PERMISSION_DENIED) return 'denied'
  if (err.code === err.TIMEOUT) return 'timeout'
  return 'unavailable'
}

function toFix(coords: {
  longitude: number
  latitude: number
  accuracy: number
}): UserFix {
  return {
    longitude: coords.longitude,
    latitude: coords.latitude,
    accuracyM: coords.accuracy,
    at: Date.now(),
  }
}

const WEB_MESSAGES: Record<GeoErrorKind, string> = {
  denied: 'Геолокация запрещена. Разрешите доступ в настройках браузера.',
  unavailable: 'Геолокация выключена или недоступна.',
  timeout: 'Не удалось определить местоположение вовремя.',
  weak: 'Слабый сигнал GPS.',
  unsupported: 'Браузер не поддерживает геолокацию.',
}

const NATIVE_MESSAGES: Record<GeoErrorKind, string> = {
  denied: 'Геолокация запрещена. Разрешите доступ в настройках приложения.',
  unavailable: 'Геолокация выключена или недоступна.',
  timeout: 'Не удалось определить местоположение вовремя.',
  weak: 'Слабый сигнал GPS.',
  unsupported: 'Геолокация не поддерживается на этом устройстве.',
}

export class GeolocationAbortedError extends Error {
  constructor() {
    super('geolocation-aborted')
    this.name = 'GeolocationAbortedError'
  }
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new GeolocationAbortedError()
}

/**
 * Запрос позиции только по явному действию «Где я?».
 * Позиция не подтверждает визит и не начисляет награды.
 * Передайте AbortSignal, чтобы игнорировать ответ после ухода с экрана.
 */
export async function requestForegroundFix(
  signal?: AbortSignal,
): Promise<
  | { ok: true; fix: UserFix; weak: boolean }
  | { ok: false; kind: GeoErrorKind; message: string }
> {
  throwIfAborted(signal)

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await Geolocation.requestPermissions()
      throwIfAborted(signal)
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        return {
          ok: false,
          kind: 'denied',
          message: NATIVE_MESSAGES.denied,
        }
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
      })
      throwIfAborted(signal)
      const fix = toFix(pos.coords)
      return { ok: true, fix, weak: fix.accuracyM > WEAK_ACCURACY_M }
    } catch (error) {
      if (error instanceof GeolocationAbortedError) throw error
      const msg = error instanceof Error ? error.message : String(error)
      if (/denied|permission/i.test(msg)) {
        return { ok: false, kind: 'denied', message: NATIVE_MESSAGES.denied }
      }
      if (/timeout/i.test(msg)) {
        return { ok: false, kind: 'timeout', message: NATIVE_MESSAGES.timeout }
      }
      return {
        ok: false,
        kind: 'unavailable',
        message: NATIVE_MESSAGES.unavailable,
      }
    }
  }

  if (!('geolocation' in navigator)) {
    return {
      ok: false,
      kind: 'unsupported',
      message: WEB_MESSAGES.unsupported,
    }
  }

  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      const onAbort = () => reject(new GeolocationAbortedError())
      if (signal?.aborted) {
        onAbort()
        return
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      navigator.geolocation.getCurrentPosition(
        (value) => {
          signal?.removeEventListener('abort', onAbort)
          resolve(value)
        },
        (error) => {
          signal?.removeEventListener('abort', onAbort)
          reject(error)
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        },
      )
    })
    throwIfAborted(signal)
    const fix = toFix(pos.coords)
    return { ok: true, fix, weak: fix.accuracyM > WEAK_ACCURACY_M }
  } catch (error) {
    if (error instanceof GeolocationAbortedError) throw error
    const kind =
      error && typeof error === 'object' && 'code' in error
        ? mapBrowserError(error as GeolocationPositionError)
        : 'unavailable'
    return { ok: false, kind, message: WEB_MESSAGES[kind] }
  }
}
