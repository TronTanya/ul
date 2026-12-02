import { load } from '@2gis/mapgl'

/** Стабильный major URL — docs.2gis.com рекомендует /api/js/v1. */
export const MAPGL_SCRIPT_URL = 'https://mapgl.2gis.com/api/js/v1'

/** MapGL CDN (~2MB) с части сетей таймаутится на TLS — уходим в fallback. */
const LOAD_TIMEOUT_MS = 5_000

type MapglApi = Awaited<ReturnType<typeof load>>

let inflight: Promise<MapglApi> | null = null

/** Запоминаем, что CDN MapGL недоступен из этой сети, чтобы не ждать таймаут снова. */
const UNREACHABLE_KEY = 'ulybka-mapgl-unreachable-at'
const UNREACHABLE_TTL_MS = 6 * 60 * 60 * 1000

export function isMapglKnownUnreachable(): boolean {
  try {
    const at = Number(window.localStorage.getItem(UNREACHABLE_KEY))
    return Number.isFinite(at) && at > 0 && Date.now() - at < UNREACHABLE_TTL_MS
  } catch {
    return false
  }
}

function rememberReachability(ok: boolean) {
  try {
    if (ok) window.localStorage.removeItem(UNREACHABLE_KEY)
    else window.localStorage.setItem(UNREACHABLE_KEY, String(Date.now()))
  } catch {
    // приватный режим / нет хранилища — просто не кэшируем
  }
}

function formatLoadError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error.trim()) return error
  return 'Скрипт mapgl.2gis.com не загрузился (сеть, блокировка или ключ).'
}

/**
 * Один общий load() на вкладку: без гонок Strict Mode / HMR,
 * с таймаутом и сбросом кэша при ошибке (чтобы «Повторить» работал).
 */
function getWindowMapgl(): MapglApi | null {
  const api = (window as Window & { mapgl?: MapglApi }).mapgl
  return api ?? null
}

export function loadMapGl(): Promise<MapglApi> {
  const existing = typeof window !== 'undefined' ? getWindowMapgl() : null
  if (existing) return Promise.resolve(existing)
  if (inflight) return inflight

  inflight = new Promise<MapglApi>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(
        new Error(
          'Таймаут загрузки MapGL. Проверьте доступ к mapgl.2gis.com и что ключ MapGL активен в Platform Manager.',
        ),
      )
    }, LOAD_TIMEOUT_MS)

    load(MAPGL_SCRIPT_URL)
      .then((api) => {
        window.clearTimeout(timer)
        resolve(api)
      })
      .catch((error) => {
        window.clearTimeout(timer)
        reject(new Error(formatLoadError(error)))
      })
  }).then(
    (api) => {
      inflight = null
      rememberReachability(true)
      return api
    },
    (error: unknown) => {
      inflight = null
      rememberReachability(false)
      throw error
    },
  )

  return inflight
}
