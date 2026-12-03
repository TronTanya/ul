import { useCallback, useEffect, useRef, useState } from 'react'
import { getPlaceById, toMapGlLngLat } from '@shared/data/catalog'
import type { DemoPhoneSnapshot } from '@shared/data/family'
import { getMapKey, supportsWebGl } from './config'
import { loadMapGl } from './loadMapGl'
import {
  markerIconFor,
  MARKER_ANCHOR,
  MARKER_SIZE,
  USER_MARKER_ICON,
} from './markers'
import type { MapStatus } from './useMapGl'
import { useLatestRef } from '../hooks/useLatestRef'

const LOADING: MapStatus = { kind: 'loading' }

type MapglApi = Awaited<ReturnType<typeof loadMapGl>>
type MapInstance = InstanceType<MapglApi['Map']>
type MarkerInstance = InstanceType<MapglApi['Marker']>
type CircleInstance = InstanceType<MapglApi['Circle']>

type UseFamilyPhoneMapOptions = {
  snapshot: DemoPhoneSnapshot | null
  visible: boolean
  retryToken: number
}

/**
 * Мини-карта телефона Нелли через официальный MapGL.
 * Координаты — только снимок участника, не navigator.geolocation.
 */
export function useFamilyPhoneMap({
  snapshot,
  visible,
  retryToken,
}: UseFamilyPhoneMapOptions) {
  const containerNodeRef = useRef<HTMLDivElement | null>(null)
  const [containerEpoch, setContainerEpoch] = useState(0)
  const mapRef = useRef<MapInstance | null>(null)
  const mapglRef = useRef<MapglApi | null>(null)
  const partnerRef = useRef<MarkerInstance | null>(null)
  const phoneRef = useRef<MarkerInstance | null>(null)
  const accuracyRef = useRef<CircleInstance | null>(null)
  const [status, setStatus] = useState<MapStatus>({ kind: 'loading' })
  // Карта создаётся заново только при смене места рядом, а не при каждом
  // обновлении координат: свежие координаты берём из ref.
  const snapshotRef = useLatestRef(snapshot)
  const nearbyPlaceId = snapshot?.nearbyPlaceId

  const containerRef = useCallback((node: HTMLDivElement | null) => {
    containerNodeRef.current = node
    setContainerEpoch((epoch) => epoch + 1)
  }, [])

  useEffect(() => {
    if (!visible) return

    let cancelled = false
    let map: MapInstance | null = null

    const boot = async () => {
      const snapshot = snapshotRef.current
      if (!containerNodeRef.current || !snapshot) return

      setStatus({ kind: 'loading' })
      const key = getMapKey()
      if (!key) {
        setStatus({
          kind: 'error',
          canRetry: false,
          message:
            'Ключ карты не задан. Текстовый статус позиции доступен ниже.',
        })
        return
      }
      if (!supportsWebGl()) {
        setStatus({
          kind: 'error',
          canRetry: false,
          message: 'WebGL недоступен — показан текстовый статус позиции.',
        })
        return
      }

      try {
        const api = await loadMapGl()
        if (cancelled || !containerNodeRef.current) return
        mapglRef.current = api

        map = new api.Map(containerNodeRef.current, {
          key,
          center: [snapshot.longitude, snapshot.latitude],
          zoom: 14.2,
          lang: 'ru',
          copyright: 'bottomLeft',
          zoomControl: false,
          enableTrackResize: true,
          defaultBackgroundColor: '#ECF3FE',
          disableZoomOnScroll: true,
        })
        mapRef.current = map
        map.invalidateSize()
        if (!cancelled) setStatus({ kind: 'ready' })
      } catch (error) {
        if (cancelled) return
        const detail =
          error instanceof Error ? error.message : 'Неизвестная ошибка'
        setStatus({
          kind: 'error',
          canRetry: true,
          message: `Карта недоступна. ${detail}`,
        })
      }
    }

    void boot()

    return () => {
      cancelled = true
      partnerRef.current?.destroy()
      partnerRef.current = null
      phoneRef.current?.destroy()
      phoneRef.current = null
      accuracyRef.current?.destroy()
      accuracyRef.current = null
      map?.destroy()
      mapRef.current = null
      mapglRef.current = null
    }
  }, [visible, retryToken, containerEpoch, nearbyPlaceId, snapshotRef])

  useEffect(() => {
    const map = mapRef.current
    const api = mapglRef.current
    if (!map || !api || status.kind !== 'ready' || !snapshot || !visible) return

    const partner = getPlaceById(snapshot.nearbyPlaceId)
    partnerRef.current?.destroy()
    partnerRef.current = null
    if (partner) {
      const icon = markerIconFor(partner)
      partnerRef.current = new api.Marker(map, {
        coordinates: toMapGlLngLat(partner),
        icon,
        size: MARKER_SIZE,
        anchor: MARKER_ANCHOR,
        zIndex: 2,
      })
    }

    const coords: [number, number] = [snapshot.longitude, snapshot.latitude]
    if (!phoneRef.current) {
      phoneRef.current = new api.Marker(map, {
        coordinates: coords,
        icon: USER_MARKER_ICON,
        size: [56, 56],
        anchor: [28, 28],
        zIndex: 10,
      })
    } else {
      phoneRef.current.setCoordinates(coords)
    }

    accuracyRef.current?.destroy()
    accuracyRef.current = new api.Circle(map, {
      coordinates: coords,
      radius: Math.max(24, snapshot.accuracyM),
      color: '#00ACED44',
      strokeWidth: 3,
      strokeColor: '#0087CD',
    })

    map.setCenter(coords)
  }, [snapshot, status.kind, visible])

  // Пока карта скрыта, показываем «загрузку»: при показе она создаётся заново.
  return { containerRef, status: visible ? status : LOADING }
}
