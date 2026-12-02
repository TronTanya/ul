import { useCallback, useEffect, useRef, useState } from 'react'
import { toMapGlLngLat } from '@shared/data/catalog'
import type { Place, UserFix } from '@shared/data/types'
import {
  CAMERA_YAKUTSK,
  getMapKey,
  supportsWebGl,
  type CameraPreset,
} from './config'
import { loadMapGl } from './loadMapGl'
import {
  CATEGORY_MARKER_ICON,
  MARKER_ANCHOR,
  MARKER_HOVER_ANCHOR,
  MARKER_HOVER_SIZE,
  MARKER_SIZE,
  USER_MARKER_ICON,
} from './markers'

type MapglApi = Awaited<ReturnType<typeof loadMapGl>>
type MapInstance = InstanceType<MapglApi['Map']>
type MarkerInstance = InstanceType<MapglApi['Marker']>
type CircleInstance = InstanceType<MapglApi['Circle']>

export type MapStatus =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string; canRetry: boolean }

export type CameraState = {
  center: [number, number]
  zoom: number
}

type UseMapGlOptions = {
  places: readonly Place[]
  selectedPlaceId: string | null
  userFix: UserFix | null
  /** Одноразовый рецентр камеры на userFix; сбрасывается через onRecenterDone. */
  recenterOnce: boolean
  initialCamera: CameraState | null
  onMarkerClick: (placeId: string) => void
  onUserDrag: () => void
  onCameraChange: (camera: CameraState) => void
  onRecenterDone: () => void
  retryToken: number
}

const STYLE_READY_TIMEOUT_MS = 12_000

class MapBootCancelledError extends Error {
  constructor() {
    super('map-boot-cancelled')
    this.name = 'MapBootCancelledError'
  }
}

function waitForStyle(map: MapInstance): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false

    const finish = (error?: Error) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      map.off('styleload', onLoad)
      map.off('styleloaderror', onError)
      map.off('error', onMapError)
      map.off('destroy', onDestroy)
      if (error) reject(error)
      else resolve()
    }

    const onLoad = () => finish()
    const onDestroy = () => finish(new MapBootCancelledError())
    const onError = () =>
      finish(
        new Error(
          'Стиль карты не загрузился. Проверьте ключ MapGL и доступ к mapgl.2gis.com.',
        ),
      )
    const onMapError = (event: { type?: string }) => {
      if (event?.type === 'invalidtilekey') {
        finish(
          new Error(
            'Ключ MapGL отклонён (invalidtilekey). Добавьте localhost в разрешённые сайты ключа в Platform Manager.',
          ),
        )
      }
    }

    const timer = window.setTimeout(() => {
      finish(
        new Error(
          'Карта не ответила вовремя. Проверьте сеть и ключ MapGL в Platform Manager.',
        ),
      )
    }, STYLE_READY_TIMEOUT_MS)

    map.on('styleload', onLoad)
    map.on('styleloaderror', onError)
    map.on('error', onMapError)
    map.on('destroy', onDestroy)
  })
}

/**
 * Официальный MapGL (`@2gis/mapgl` → mapgl.2gis.com).
 * @see https://docs.2gis.com/en/mapgl/objects/markers
 */
export function useMapGl({
  places,
  selectedPlaceId,
  userFix,
  recenterOnce,
  initialCamera,
  onMarkerClick,
  onUserDrag,
  onCameraChange,
  onRecenterDone,
  retryToken,
}: UseMapGlOptions) {
  const containerNodeRef = useRef<HTMLDivElement | null>(null)
  const [containerEpoch, setContainerEpoch] = useState(0)
  const mapRef = useRef<MapInstance | null>(null)
  const mapglRef = useRef<MapglApi | null>(null)
  const markersRef = useRef<MarkerInstance[]>([])
  const userMarkerRef = useRef<MarkerInstance | null>(null)
  const accuracyRef = useRef<CircleInstance | null>(null)
  const onMarkerClickRef = useRef(onMarkerClick)
  const onUserDragRef = useRef(onUserDrag)
  const onCameraChangeRef = useRef(onCameraChange)
  const onRecenterDoneRef = useRef(onRecenterDone)
  const initialCameraRef = useRef(initialCamera)

  onMarkerClickRef.current = onMarkerClick
  onUserDragRef.current = onUserDrag
  onCameraChangeRef.current = onCameraChange
  onRecenterDoneRef.current = onRecenterDone
  initialCameraRef.current = initialCamera

  const [status, setStatus] = useState<MapStatus>({ kind: 'loading' })

  const containerRef = useCallback((node: HTMLDivElement | null) => {
    containerNodeRef.current = node
    // И attach, и detach — перезапуск эффекта (destroy при уходе с вкладки).
    setContainerEpoch((epoch) => epoch + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    let map: MapInstance | null = null
    let removeListeners: (() => void) | undefined

    const boot = async () => {
      const container = containerNodeRef.current
      // Ждём callback-ref: не оставляем вечный «Загружаем…» без контейнера.
      if (!container) return

      setStatus({ kind: 'loading' })
      const key = getMapKey()
      if (!key) {
        setStatus({
          kind: 'error',
          canRetry: false,
          message:
            'Ключ карты не задан. Добавьте VITE_2GIS_MAP_KEY в .env.local и перезапустите приложение. Список партнёров доступен ниже.',
        })
        return
      }
      if (!supportsWebGl()) {
        setStatus({
          kind: 'error',
          canRetry: false,
          message:
            'WebGL недоступен в этом браузере — карта не может отобразиться. Список партнёров доступен ниже.',
        })
        return
      }

      try {
        const api = await loadMapGl()
        if (cancelled || !containerNodeRef.current) return
        mapglRef.current = api

        const camera = initialCameraRef.current
        map = new api.Map(containerNodeRef.current, {
          key,
          center: camera?.center ?? CAMERA_YAKUTSK.center,
          zoom: camera?.zoom ?? CAMERA_YAKUTSK.zoom,
          lang: 'ru',
          // Атрибуция провайдера (MapOptions.copyright).
          copyright: 'bottomLeft',
          // Макет «04 Карта»: без кнопок зума, только жесты.
          zoomControl: false,
          enableTrackResize: true,
          defaultBackgroundColor: '#ECF3FE',
        })
        mapRef.current = map

        const persistCamera = () => {
          const current = mapRef.current
          if (!current) return
          onCameraChangeRef.current({
            center: current.getCenter() as [number, number],
            zoom: current.getZoom(),
          })
        }

        const onMove = () => onUserDragRef.current()
        map.on('movestart', onMove)
        map.on('zoomstart', onMove)
        map.on('moveend', persistCamera)
        map.on('zoomend', persistCamera)
        removeListeners = () => {
          map?.off('movestart', onMove)
          map?.off('zoomstart', onMove)
          map?.off('moveend', persistCamera)
          map?.off('zoomend', persistCamera)
        }

        // После возврата из списка / деталей контейнер мог сменить размер.
        map.invalidateSize()

        await waitForStyle(map)
        if (cancelled) return

        map.invalidateSize()
        setStatus({ kind: 'ready' })
      } catch (error) {
        if (cancelled || error instanceof MapBootCancelledError) return
        const detail =
          error instanceof Error ? error.message : 'Неизвестная ошибка'
        setStatus({
          kind: 'error',
          canRetry: true,
          message: `Не удалось загрузить карту 2ГИС. ${detail} Список партнёров доступен ниже.`,
        })
      }
    }

    void boot()

    return () => {
      cancelled = true
      removeListeners?.()
      for (const marker of markersRef.current) marker.destroy()
      markersRef.current = []
      userMarkerRef.current?.destroy()
      userMarkerRef.current = null
      accuracyRef.current?.destroy()
      accuracyRef.current = null
      map?.destroy()
      mapRef.current = null
      mapglRef.current = null
    }
  }, [retryToken, containerEpoch])

  useEffect(() => {
    const map = mapRef.current
    const api = mapglRef.current
    if (!map || !api || status.kind !== 'ready') return

    for (const marker of markersRef.current) marker.destroy()
    markersRef.current = []

    for (const place of places) {
      const icon = CATEGORY_MARKER_ICON[place.category]
      const selected = place.id === selectedPlaceId
      const marker = new api.Marker(map, {
        coordinates: toMapGlLngLat(place),
        icon,
        hoverIcon: icon,
        size: selected ? MARKER_HOVER_SIZE : MARKER_SIZE,
        hoverSize: MARKER_HOVER_SIZE,
        anchor: selected ? MARKER_HOVER_ANCHOR : MARKER_ANCHOR,
        hoverAnchor: MARKER_HOVER_ANCHOR,
        zIndex: selected ? 5 : 1,
        userData: { placeId: place.id },
      })
      marker.on('click', () => {
        onMarkerClickRef.current(place.id)
      })
      markersRef.current.push(marker)
    }
  }, [places, selectedPlaceId, status.kind])

  useEffect(() => {
    const map = mapRef.current
    const api = mapglRef.current
    if (!map || !api || status.kind !== 'ready') return

    if (!userFix) {
      userMarkerRef.current?.destroy()
      userMarkerRef.current = null
      accuracyRef.current?.destroy()
      accuracyRef.current = null
      return
    }

    const coords: [number, number] = [userFix.longitude, userFix.latitude]

    if (!userMarkerRef.current) {
      userMarkerRef.current = new api.Marker(map, {
        coordinates: coords,
        icon: USER_MARKER_ICON,
        size: [56, 56],
        anchor: [28, 28],
        zIndex: 10,
      })
    } else {
      userMarkerRef.current.setCoordinates(coords)
    }

    accuracyRef.current?.destroy()
    accuracyRef.current = new api.Circle(map, {
      coordinates: coords,
      radius: Math.max(24, userFix.accuracyM),
      color: '#00ACED44',
      strokeWidth: 3,
      strokeColor: '#0087CD',
    })

    if (recenterOnce) {
      map.setCenter(coords)
      onRecenterDoneRef.current()
    }
  }, [userFix, recenterOnce, status.kind])

  const flyTo = useCallback((preset: CameraPreset) => {
    const map = mapRef.current
    if (!map) return
    map.setCenter(preset.center)
    map.setZoom(preset.zoom)
  }, [])

  const centerOn = useCallback((lng: number, lat: number, zoom?: number) => {
    const map = mapRef.current
    if (!map) return
    map.setCenter([lng, lat])
    if (typeof zoom === 'number') map.setZoom(zoom)
  }, [])

  const invalidateSize = useCallback(() => {
    mapRef.current?.invalidateSize()
  }, [])

  return { containerRef, status, flyTo, centerOn, invalidateSize }
}
