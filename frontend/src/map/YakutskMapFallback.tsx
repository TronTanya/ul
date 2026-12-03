import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Place } from '@shared/data/types'
import { useLatestRef } from '../hooks/useLatestRef'
import { CAMERA_YAKUTSK } from './config'
import { MARKER_ANCHOR, MARKER_SIZE, markerIconFor, USER_MARKER_ICON } from './markers'
import type { CameraState } from './useMapGl'

// Local metres around Yakutsk, matching the packaged OpenStreetMap SVG.
const origin = { lng: 129.73, lat: 62.031 }
const metresPerDegreeLat = 110_540
const metresPerDegreeLng = 111_320 * Math.cos(origin.lat * Math.PI / 180)
const bounds = L.latLngBounds([-8100, -7100], [9400, 7100])
const zoomOffset = 17

function project(longitude: number, latitude: number): L.LatLngTuple {
  return [(latitude - origin.lat) * metresPerDegreeLat, (longitude - origin.lng) * metresPerDegreeLng]
}

type Props = {
  places: readonly Place[]
  selectedPlaceId: string | null
  userFix: { longitude: number; latitude: number } | null
  recenterOnce: boolean
  initialCamera: CameraState | null
  onMarkerClick: (placeId: string) => void
  onCameraChange: (camera: CameraState) => void
  onRecenterDone: () => void
  onFailed: () => void
}

export function YakutskMapFallback({
  places, selectedPlaceId, userFix, recenterOnce, initialCamera,
  onMarkerClick, onCameraChange, onRecenterDone, onFailed,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const initialCameraRef = useRef(initialCamera)
  const callbacks = useLatestRef({ onMarkerClick, onCameraChange, onFailed })
  const [map, setMap] = useState<L.Map | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const controller = new AbortController()
    let instance: L.Map | undefined
    let resize: ResizeObserver | undefined

    async function load() {
      const response = await fetch('/maps/yakutsk.svg', { signal: controller.signal })
      if (!response.ok) throw new Error('Карта Якутска недоступна')
      const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement
      if (svg.namespaceURI !== 'http://www.w3.org/2000/svg' || svg.localName !== 'svg') {
        throw new Error('Не удалось прочитать карту Якутска')
      }
      if (controller.signal.aborted || !container) return

      const camera = initialCameraRef.current ?? CAMERA_YAKUTSK
      const next = L.map(container, {
        crs: L.CRS.Simple,
        minZoom: -5,
        maxZoom: 1,
        zoomSnap: 0.25,
        maxBounds: bounds,
        maxBoundsViscosity: 1,
        scrollWheelZoom: false,
        zoomControl: false,
      }).setView(project(...camera.center), camera.zoom - zoomOffset)
      instance = next
      L.control.zoom({ zoomInTitle: 'Приблизить', zoomOutTitle: 'Отдалить' }).addTo(next)
      next.attributionControl.setPrefix(false)
      L.svgOverlay(svg as unknown as SVGElement, bounds, {
        attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
      }).addTo(next)
      next.on('moveend', () => {
        const { lat: y, lng: x } = next.getCenter()
        callbacks.current.onCameraChange({
          center: [x / metresPerDegreeLng + origin.lng, y / metresPerDegreeLat + origin.lat],
          zoom: next.getZoom() + zoomOffset,
        })
      })
      resize = new ResizeObserver(() => next.invalidateSize({ pan: false }))
      resize.observe(container)
      setMap(next)
    }

    void load().catch(() => {
      if (!controller.signal.aborted) callbacks.current.onFailed()
    })
    return () => {
      controller.abort()
      resize?.disconnect()
      instance?.remove()
    }
  }, [callbacks])

  useEffect(() => {
    if (!map) return
    const markers = L.layerGroup().addTo(map)
    for (const place of places) {
      L.marker(project(place.longitude, place.latitude), {
        icon: L.icon({ iconUrl: markerIconFor(place), iconSize: MARKER_SIZE, iconAnchor: MARKER_ANCHOR }),
        alt: place.title,
        title: place.title,
        zIndexOffset: place.id === selectedPlaceId ? 1000 : 0,
      })
        .on('click', () => callbacks.current.onMarkerClick(place.id))
        .addTo(markers)
    }
    return () => { markers.remove() }
  }, [map, places, selectedPlaceId, callbacks])

  const selected = places.find((place) => place.id === selectedPlaceId)
  useEffect(() => {
    if (map && selected) {
      map.setView(project(selected.longitude, selected.latitude), Math.max(map.getZoom(), -2))
    }
  }, [map, selected])

  useEffect(() => {
    if (!map || !userFix) return
    const position = project(userFix.longitude, userFix.latitude)
    if (recenterOnce) {
      if (bounds.contains(position)) map.setView(position, Math.max(map.getZoom(), -2))
      onRecenterDone()
    }
    const marker = L.marker(position, {
      icon: L.icon({ iconUrl: USER_MARKER_ICON, iconSize: [36, 36], iconAnchor: [18, 18] }),
      interactive: false,
      keyboard: false,
      alt: 'Моё местоположение',
    }).addTo(map)
    return () => { marker.remove() }
  }, [map, userFix, recenterOnce, onRecenterDone])

  return (
    <div className="map-stage__fallback">
      <div ref={containerRef} className="map-stage__canvas map-stage__canvas--local" />
      {!map && <div className="map-stage__status" role="status">Загрузка карты Якутска…</div>}
    </div>
  )
}
