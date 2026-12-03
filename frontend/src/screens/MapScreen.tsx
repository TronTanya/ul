import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PlaceCard } from '../components/PlaceCard'
import {
  distanceMeters,
  formatDistanceMeters,
  getPlaceById,
  getPlaceDetailAction,
  getPlacesByCategory,
  MAP_FILTERS,
  openPartnerRoute,
  placeMatchesFilter,
} from '@shared/data/catalog'
import type { MapFilterId, Place, UserFix } from '@shared/data/types'
import { Icon } from '../icons'
import { CAMERA_YAKUTSK, getMapKey } from '../map/config'
import { YakutskMapFallback } from '../map/YakutskMapFallback'
import {
  GeolocationAbortedError,
  requestForegroundFix,
} from '../map/geolocation'
import { getMapSession, patchMapSession } from '../map/session'
import { isMapglKnownUnreachable } from '../map/loadMapGl'
import { useMapGl } from '../map/useMapGl'
import { useAppNav } from '../state/appNav'
import { Button, CategoryFilter, SearchField } from '../ui'
import './MapScreen.css'

/** Точка «рядом с центром», пока геолокация не получена. */
const DEMO_ORIGIN = {
  longitude: CAMERA_YAKUTSK.center[0] - 0.004,
  latitude: CAMERA_YAKUTSK.center[1] + 0.002,
}

function getPendingFocusPlace() {
  const id = getMapSession().pendingFocusPlaceId
  return id ? getPlaceById(id) ?? null : null
}

function filterFromSession(saved: MapFilterId): MapFilterId {
  return MAP_FILTERS.some((item) => item.id === saved) ? saved : 'all'
}

export function MapScreen() {
  const { openCoffee, goToFamily, mapFocusNonce } = useAppNav()
  const initial = getMapSession()
  const geoAbortRef = useRef<AbortController | null>(null)

  const [filter, setFilter] = useState<MapFilterId>(() => {
    const saved = filterFromSession(initial.filter)
    const focus = getPendingFocusPlace()
    return !focus || placeMatchesFilter(focus, saved) ? saved : 'all'
  })
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(() => {
    const focus = getPendingFocusPlace()
    if (focus) return focus.id
    const saved = initial.selectedPlaceId ? getPlaceById(initial.selectedPlaceId) : undefined
    return saved && placeMatchesFilter(saved, filterFromSession(initial.filter)) ? saved.id : null
  })
  // Запрос «показать место на карте» с других экранов: выделяем место сразу
  // при рендере, а центрирование карты делает эффект ниже.
  const [focusNonce, setFocusNonce] = useState(mapFocusNonce)
  if (focusNonce !== mapFocusNonce) {
    setFocusNonce(mapFocusNonce)
    const focus = getPendingFocusPlace()
    if (focus) {
      setSelectedPlaceId(focus.id)
      setFilter((current) => (placeMatchesFilter(focus, current) ? current : 'all'))
    }
  }
  const [retryToken, setRetryToken] = useState(0)
  const [preferredEngine, setPreferredEngine] = useState<'mapgl' | 'local'>(() =>
    !getMapKey() || isMapglKnownUnreachable() ? 'local' : 'mapgl',
  )
  const [localMapFailed, setLocalMapFailed] = useState(false)
  const [userFix, setUserFix] = useState<UserFix | null>(null)
  const [recenterOnce, setRecenterOnce] = useState(false)
  const [geoMessage, setGeoMessage] = useState<string | null>(null)
  const [geoPending, setGeoPending] = useState(false)
  const [camera, setCamera] = useState(initial.camera)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  const places = useMemo(() => {
    const base = getPlacesByCategory(filter)
    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter((place) => {
      const haystack =
        `${place.title} ${place.district} ${place.address} ${place.offerLabel}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [filter, query])

  const selectedPlace = selectedPlaceId
    ? getPlaceById(selectedPlaceId)
    : undefined

  const distanceLabel = useMemo(() => {
    if (!selectedPlace) return ''
    const origin = userFix ?? DEMO_ORIGIN
    return formatDistanceMeters(
      distanceMeters(
        origin.longitude,
        origin.latitude,
        selectedPlace.longitude,
        selectedPlace.latitude,
      ),
    )
  }, [selectedPlace, userFix])

  useEffect(() => {
    patchMapSession({
      filter,
      viewMode: 'map',
      selectedPlaceId,
      camera,
    })
  }, [filter, selectedPlaceId, camera])

  useEffect(() => {
    return () => {
      geoAbortRef.current?.abort()
      geoAbortRef.current = null
    }
  }, [])

  const selectPlace = useCallback((placeId: string) => {
    setSelectedPlaceId(placeId)
    setGeoMessage(null)
  }, [])

  const closePlaceCard = useCallback(() => {
    if (window.history.state?.ulybkaPlace) {
      window.history.back()
      return
    }
    setSelectedPlaceId(null)
  }, [])

  const onUserDrag = useCallback(() => {
    setRecenterOnce(false)
  }, [])

  const onRecenterDone = useCallback(() => {
    setRecenterOnce(false)
  }, [])

  const { containerRef, status, centerOn, invalidateSize } = useMapGl({
    places,
    selectedPlaceId,
    userFix,
    recenterOnce,
    initialCamera: camera,
    onMarkerClick: selectPlace,
    onUserDrag,
    onCameraChange: setCamera,
    onRecenterDone,
    retryToken,
  })

  const mapEngine =
    preferredEngine === 'mapgl' && status.kind === 'error' ? 'local' : preferredEngine
  const mapReady = status.kind === 'ready' || (mapEngine === 'local' && !localMapFailed)

  useEffect(() => {
    if (status.kind !== 'ready') return
    invalidateSize()
  }, [status.kind, invalidateSize, selectedPlaceId, searchOpen])

  const retryMap = useCallback(() => {
    setLocalMapFailed(false)
    setPreferredEngine(getMapKey() ? 'mapgl' : 'local')
    setRetryToken((token) => token + 1)
  }, [])

  useEffect(() => {
    const pending = getMapSession().pendingFocusPlaceId
    if (!pending) return
    const place = getPlaceById(pending)
    if (!place) {
      patchMapSession({ pendingFocusPlaceId: null })
      return
    }


    if (mapReady) {
      patchMapSession({ pendingFocusPlaceId: null })
      centerOn(place.longitude, place.latitude, 15)
      return
    }

    if (status.kind === 'error') {
      patchMapSession({ pendingFocusPlaceId: null })
    }
  }, [mapFocusNonce, mapReady, status.kind, centerOn])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectedPlaceId) {
        event.preventDefault()
        closePlaceCard()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedPlaceId, closePlaceCard])

  useEffect(() => {
    if (!selectedPlaceId) return
    const marker = `place:${selectedPlaceId}`
    if (window.history.state?.ulybkaPlace !== marker) {
      window.history.pushState({ ulybkaPlace: marker }, '')
    }
    const onPop = () => {
      setSelectedPlaceId(null)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [selectedPlaceId])

  const handleFilter = (next: MapFilterId) => {
    setFilter(next)
    if (selectedPlace && !placeMatchesFilter(selectedPlace, next)) {
      setSelectedPlaceId(null)
    }
  }

  const handleLocate = async () => {
    geoAbortRef.current?.abort()
    const controller = new AbortController()
    geoAbortRef.current = controller

    setGeoPending(true)
    setGeoMessage(null)

    try {
      const result = await requestForegroundFix(controller.signal)
      if (controller.signal.aborted) return

      setGeoPending(false)

      if (!result.ok) {
        setUserFix(null)
        setRecenterOnce(false)
        setGeoMessage(result.message)
        return
      }

      setUserFix(result.fix)
      setRecenterOnce(true)
      setGeoMessage(
        result.weak
          ? `Местоположение найдено (±${Math.round(result.fix.accuracyM)} м)`
          : `Вы здесь (±${Math.round(result.fix.accuracyM)} м)`,
      )
    } catch (error) {
      if (
        error instanceof GeolocationAbortedError ||
        controller.signal.aborted
      ) {
        return
      }
      setGeoPending(false)
      setGeoMessage('Не удалось определить местоположение вовремя.')
    }
  }

  const handleDetails = (place: Place) => {
    const action = getPlaceDetailAction(place)
    if (action === 'coffee') {
      // Просмотр / переход в программу — без смены чужих отметок на карте.
      openCoffee({ placeId: place.id })
      return
    }
    if (action === 'family') {
      // Возврат в тот же квест; выбор участников живёт в session-модуле.
      if (place.programIds.includes('family-museum-quest')) {
        goToFamily({ focusQuest: true })
      } else {
        // Театр и парк — квесты с «Улыбкой Kids» в разделе «Семья».
        goToFamily()
      }
    }
  }

  const handleRoute = (place: Place) => {
    openPartnerRoute(place)
  }

  return (
    <section className="map-screen" aria-labelledby="map-title">
      <header className="map-screen__chrome">
        <div className="map-screen__top">
          <h1 id="map-title" className="map-screen__title">
            Карта
          </h1>
          <button
            type="button"
            className={`map-screen__search-toggle${searchOpen ? ' is-active' : ''}`}
            aria-label={searchOpen ? 'Скрыть поиск' : 'Поиск партнёров'}
            aria-pressed={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            <Icon name="search" size={20} tone={searchOpen ? 'active' : 'inactive'} />
          </button>
        </div>

        {searchOpen ? (
          <div className="map-screen__search-wrap">
            <SearchField
              className="map-screen__search"
              value={query}
              onChangeValue={setQuery}
              placeholder="Поиск партнёров"
              label="Поиск партнёров"
              autoFocus
            />
            {query.trim() && places.length > 0 ? (
              <ul className="map-screen__results" role="listbox" aria-label="Результаты поиска">
                {places.map((place) => (
                  <li key={place.id}>
                    <button
                      type="button"
                      className="map-screen__result"
                      role="option"
                      aria-selected={place.id === selectedPlaceId}
                      onClick={() => {
                        selectPlace(place.id)
                        setSearchOpen(false)
                        setQuery('')
                        if (mapReady) {
                          centerOn(place.longitude, place.latitude, 15)
                        }
                      }}
                    >
                      <span className="map-screen__result-title">{place.title}</span>
                      <span className="map-screen__result-offer">{place.offerLabel}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : query.trim() ? (
              <p className="map-screen__results map-screen__results--empty" role="status">
                Ничего не найдено по запросу «{query.trim()}»
              </p>
            ) : null}
          </div>
        ) : null}

        <CategoryFilter
          className="map-screen__filters"
          options={MAP_FILTERS}
          value={filter}
          onChange={handleFilter}
        />
      </header>

      {geoMessage ? (
        <p className="map-screen__geo" role="status">
          {geoMessage}
        </p>
      ) : null}

      <div className="map-stage" aria-label="Карта Якутска">
        <div
          ref={containerRef}
          className={`map-stage__canvas${mapEngine === 'local' ? ' map-stage__canvas--parked' : ''}`}
        />

        {mapEngine === 'local' && !localMapFailed ? (
          <YakutskMapFallback
            key={retryToken}
            places={places}
            selectedPlaceId={selectedPlaceId}
            userFix={userFix}
            recenterOnce={recenterOnce}
            initialCamera={camera}
            onMarkerClick={selectPlace}
            onCameraChange={setCamera}
            onRecenterDone={onRecenterDone}
            onFailed={() => setLocalMapFailed(true)}
          />
        ) : null}

        {mapEngine === 'mapgl' && status.kind === 'loading' ? (
          <div className="map-stage__status map-stage__status--loading" role="status">
            <div className="map-stage__loading-card">
              <span className="map-stage__spinner" aria-hidden="true" />
              <p className="map-stage__status-title">Загрузка карты</p>
              <p className="map-stage__status-copy">Подключаем 2ГИС…</p>
            </div>
          </div>
        ) : null}

        {mapEngine === 'local' && localMapFailed ? (
          <div className="map-stage__status map-stage__status--error">
            <div className="map-stage__error-card" role="alert">
              <div className="map-stage__error-head">
                <span className="map-stage__error-icon" aria-hidden="true">
                  <Icon name="wifi-off" size={20} />
                </span>
                <div>
                  <p className="map-stage__status-title">Карта недоступна</p>
                  <p className="map-stage__status-copy">
                    Не удалось загрузить карту Якутска. Проверьте подключение и повторите попытку.
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                className="map-stage__retry"
                onClick={retryMap}
              >
                <Icon name="refresh" size={18} />
                Повторить
              </Button>
              {places.length > 0 ? (
                <>
                  <p className="map-stage__fallback-caption">Места из каталога</p>
                  <ul className="map-stage__fallback-list">
                    {places.map((place) => (
                      <li key={place.id}>
                        <button
                          type="button"
                          className="map-stage__fallback-item"
                          onClick={() => selectPlace(place.id)}
                        >
                          <span className="map-stage__fallback-copy">
                            <span className="map-stage__fallback-title">
                              {place.title}
                            </span>
                            <span className="map-stage__fallback-offer">
                              {place.offerLabel}
                            </span>
                          </span>
                          <Icon name="chevron-right" size={18} tone="inactive" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className="map-screen__locate"
          onClick={() => void handleLocate()}
          disabled={geoPending}
          aria-label={geoPending ? 'Определяем местоположение' : 'Моё местоположение'}
        >
          <Icon name="location" size={22} tone="active" />
        </button>

        {selectedPlace ? (
          <PlaceCard
            place={selectedPlace}
            distanceLabel={distanceLabel}
            onClose={closePlaceCard}
            onRoute={handleRoute}
            onDetails={
              getPlaceDetailAction(selectedPlace) === 'offer'
                ? undefined
                : handleDetails
            }
            detailsLabel={
              getPlaceDetailAction(selectedPlace) === 'family'
                ? 'К заданию'
                : 'Подробнее'
            }
          />
        ) : null}
      </div>
    </section>
  )
}
