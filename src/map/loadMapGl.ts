import { load } from '@2gis/mapgl'

/** Стабильный major URL — docs.2gis.com рекомендует /api/js/v1. */
export const MAPGL_SCRIPT_URL = 'https://mapgl.2gis.com/api/js/v1'

/** MapGL CDN (~2MB) с части сетей таймаутится на TLS — уходим в fallback. */
const LOAD_TIMEOUT_MS = 12_000

type MapglApi = Awaited<ReturnType<typeof load>>

let inflight: Promise<MapglApi> | null = null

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
      return api
    },
    (error: unknown) => {
      inflight = null
      throw error
    },
  )

  return inflight
}
