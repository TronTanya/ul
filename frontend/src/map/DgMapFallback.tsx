import { useEffect, useRef, useState } from 'react'
import type { Place } from '@shared/data/types'
import { CAMERA_YAKUTSK, getMapKey } from './config'
import {
  loadDgMaps,
  type DgLayer,
  type DgMap,
  type DgMarker,
  type DgTileEvent,
} from './loadDgMaps'
import type { CameraState } from './useMapGl'

/** Сколько ждать тайл, прежде чем запросить его с другого сервера. */
const TILE_STALL_MS = 6_000
const TILE_MAX_RETRIES = 4

/**
 * Тайлы раздают tile0…tile3-sdk.maps.2gis.com. При нестабильной сети часть
 * серверов зависает на десятки секунд — тогда на карте остаются пустые
 * квадраты. Перезапрашиваем такой тайл через следующий сервер.
 */
function nextTileServer(src: string, attempt: number): string {
  return src.replace(
    /tile(\d)-sdk/,
    (_, digit: string) => `tile${(Number(digit) + attempt) % 4}-sdk`,
  )
}

function watchTiles(map: DgMap, container: HTMLElement): () => void {
  const attempts = new WeakMap<HTMLImageElement, number>()
  const timers = new Map<HTMLImageElement, number>()
  const layers: DgLayer[] = []

  const clearTimer = (tile: HTMLImageElement) => {
    const timer = timers.get(tile)
    if (timer !== undefined) window.clearTimeout(timer)
    timers.delete(tile)
  }

  const retry = (tile: HTMLImageElement) => {
    clearTimer(tile)
    const attempt = (attempts.get(tile) ?? 0) + 1
    if (attempt > TILE_MAX_RETRIES || !tile.isConnected) return
    attempts.set(tile, attempt)
    tile.src = nextTileServer(tile.src, attempt)
    arm(tile)
  }

  const arm = (tile: HTMLImageElement) => {
    clearTimer(tile)
    timers.set(
      tile,
      window.setTimeout(() => {
        if (!tile.complete || tile.naturalWidth === 0) retry(tile)
        else timers.delete(tile)
      }, TILE_STALL_MS),
    )
  }

  const onStart = (event: DgTileEvent) => event.tile && arm(event.tile)
  const onLoad = (event: DgTileEvent) => event.tile && clearTimer(event.tile)
  const onError = (event: DgTileEvent) => event.tile && retry(event.tile)

  map.eachLayer((layer) => {
    if (!layer.on) return
    layer.on('tileloadstart', onStart)
    layer.on('tileload', onLoad)
    layer.on('tileerror', onError)
    layers.push(layer)
  })

  // Первые тайлы начинают грузиться ещё в конструкторе карты — до подписки.
  container.querySelectorAll<HTMLImageElement>('img.leaflet-tile').forEach((tile) => {
    if (!tile.complete || tile.naturalWidth === 0) arm(tile)
  })

  return () => {
    for (const layer of layers) {
      layer.off?.('tileloadstart', onStart)
      layer.off?.('tileload', onLoad)
      layer.off?.('tileerror', onError)
    }
    for (const timer of timers.values()) window.clearTimeout(timer)
    timers.clear()
  }
}

type DgMapFallbackProps = {
  places: readonly Place[]
  selectedPlaceId: string | null
  userFix: { longitude: number; latitude: number } | null
  initialCamera: CameraState | null
  focusPlaceId: string | null
  onMarkerClick: (placeId: string) => void
  onCameraChange: (camera: CameraState) => void
  onFailed: () => void
}

/**
 * Интерактивный fallback на Maps API 2.0, если MapGL CDN недоступен.
 * Координаты DG — [lat, lng], в отличие от MapGL [lng, lat].
 */
export function DgMapFallback({
  places,
  selectedPlaceId,
  userFix,
  initialCamera,
  focusPlaceId,
  onMarkerClick,
  onCameraChange,
  onFailed,
}: DgMapFallbackProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<DgMap | null>(null)
  const markersRef = useRef<DgMarker[]>([])
  const userMarkerRef = useRef<DgMarker | null>(null)
  const onMarkerClickRef = useRef(onMarkerClick)
  const onCameraChangeRef = useRef(onCameraChange)
  const onFailedRef = useRef(onFailed)
  onMarkerClickRef.current = onMarkerClick
  onCameraChangeRef.current = onCameraChange
  onFailedRef.current = onFailed

  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    let map: DgMap | null = null
    let resizeObserver: ResizeObserver | null = null
    let stopTileWatch: (() => void) | null = null

    const boot = async () => {
      if (!containerRef.current) return
      const dg = await loadDgMaps()
      if (cancelled || !containerRef.current) return

      const centerLng =
        initialCamera?.center[0] ?? CAMERA_YAKUTSK.center[0]
      const centerLat =
        initialCamera?.center[1] ?? CAMERA_YAKUTSK.center[1]
      const zoom = initialCamera?.zoom ?? CAMERA_YAKUTSK.zoom
      const key = getMapKey()

      const nextMap = dg.map(containerRef.current, {
        center: [centerLat, centerLng],
        zoom: Math.round(zoom),
        fullscreenControl: false,
        zoomControl: true,
        poi: false,
        ...(key ? { key } : {}),
      })
      map = nextMap
      mapRef.current = nextMap
      stopTileWatch = watchTiles(nextMap, containerRef.current)

      const persist = () => {
        const current = mapRef.current
        if (!current) return
        const c = current.getCenter()
        onCameraChangeRef.current({
          center: [c.lng, c.lat],
          zoom: current.getZoom(),
        })
      }
      nextMap.on('moveend', persist)
      nextMap.on('zoomend', persist)
      requestAnimationFrame(() => nextMap.invalidateSize())
      // Контейнер дотягивается до финального размера после монтирования —
      // без пересчёта Leaflet не грузит тайлы в «новой» части области.
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => nextMap.invalidateSize())
        resizeObserver.observe(containerRef.current)
      }
      if (!cancelled) setReady(true)
    }

    void boot().catch((error: unknown) => {
      console.error('[DgMapFallback] Maps API 2.0 не загрузился', error)
      if (!cancelled) onFailedRef.current()
    })

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      stopTileWatch?.()
      setReady(false)
      for (const marker of markersRef.current) marker.remove()
      markersRef.current = []
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map?.remove()
      mapRef.current = null
    }
    // initialCamera — снимок на момент перехода в fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const dg = window.DG
    if (!ready || !map || !dg) return

    for (const marker of markersRef.current) marker.remove()
    markersRef.current = []

    for (const place of places) {
      const marker = dg.marker([place.latitude, place.longitude]).addTo(map)
      marker.bindLabel(place.offerLabel, { static: true })
      const placeId = place.id
      marker.on('click', () => onMarkerClickRef.current(placeId))
      markersRef.current.push(marker)
    }
  }, [places, selectedPlaceId, ready])

  useEffect(() => {
    const map = mapRef.current
    const dg = window.DG
    if (!ready || !map || !dg) return

    userMarkerRef.current?.remove()
    userMarkerRef.current = null
    if (!userFix) return

    userMarkerRef.current = dg
      .marker([userFix.latitude, userFix.longitude])
      .addTo(map)
  }, [userFix, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !focusPlaceId) return
    const place = places.find((item) => item.id === focusPlaceId)
    if (!place) return
    map.setView([place.latitude, place.longitude], 15)
  }, [focusPlaceId, places, ready])

  return (
    <div className="map-stage__fallback">
      <div ref={containerRef} className="map-stage__canvas" />
      <p className="map-stage__fallback-note">Карта 2ГИС</p>
    </div>
  )
}
