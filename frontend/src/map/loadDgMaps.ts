/** Maps API 2.0 — доступен, когда MapGL CDN (mapgl.2gis.com) недоступен. */
export const DG_LOADER_URL =
  'https://maps.api.2gis.ru/2.0/loader.js?pkg=full'

export type DgMap = {
  setView: (latLng: [number, number], zoom?: number) => void
  getCenter: () => { lat: number; lng: number }
  getZoom: () => number
  on: (event: string, handler: () => void) => void
  off: (event: string, handler: () => void) => void
  remove: () => void
  invalidateSize: () => void
  eachLayer: (fn: (layer: DgLayer) => void) => void
}

/** Событие тайлового слоя Leaflet (tileloadstart / tileerror / tileload). */
export type DgTileEvent = { tile?: HTMLImageElement }

export type DgLayer = {
  on?: (event: string, handler: (event: DgTileEvent) => void) => void
  off?: (event: string, handler: (event: DgTileEvent) => void) => void
}

export type DgMarker = {
  addTo: (map: DgMap) => DgMarker
  bindLabel: (text: string, options?: { static?: boolean }) => DgMarker
  on: (event: string, handler: () => void) => void
  remove: () => void
}

/** Без метода then — иначе Promise.resolve(DG) разворачивает thenable в void. */
export type DgMapsApi = {
  map: (
    container: string | HTMLElement,
    options: {
      center: [number, number]
      zoom: number
      fullscreenControl?: boolean
      zoomControl?: boolean
      poi?: boolean
      /** Ключ тайлов. Встроенный ключ Maps API 2.0 получает 403 на tile*-sdk. */
      key?: string
    },
  ) => DgMap
  marker: (latLng: [number, number]) => DgMarker
}

type DgLoader = DgMapsApi & {
  then: (cb: () => void) => void
}

declare global {
  interface Window {
    DG?: DgLoader
  }
}

let inflight: Promise<DgMapsApi> | null = null

/**
 * window.DG — thenable: resolve(DG) заставил бы Promise вызвать DG.then
 * и получить undefined. Отдаём обёртку без метода then.
 * После загрузки пакета 2ГИС заменяет window.DG полным API, поэтому
 * берём актуальный объект в момент вызова, а не ссылку на загрузчик.
 */
function asApi(loader: DgLoader): DgMapsApi {
  const current = (): DgLoader => window.DG ?? loader
  return {
    map: (container, options) => current().map(container, options),
    marker: (latLng) => current().marker(latLng),
  }
}

export function loadDgMaps(): Promise<DgMapsApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('DG Maps только в браузере'))
  }
  if (inflight) return inflight

  const pending = new Promise<DgMapsApi>((resolve, reject) => {
    const finish = (loader: DgLoader) => {
      loader.then(() => resolve(asApi(loader)))
    }

    if (window.DG) {
      finish(window.DG)
      return
    }

    const script = document.createElement('script')
    script.src = DG_LOADER_URL
    script.async = true
    script.dataset.ulybkaDg = '1'
    script.onload = () => {
      const dg = window.DG
      if (!dg) {
        reject(new Error('loader.js загрузился без window.DG'))
        return
      }
      finish(dg)
    }
    script.onerror = () => {
      reject(new Error('Не удалось загрузить maps.api.2gis.ru'))
    }
    document.head.appendChild(script)
  })

  inflight = pending.then(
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
