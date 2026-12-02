import { PLACES } from '@shared/data/catalog'
import { MapMarker } from '../ui'
import './MapPreview.css'

type MapPreviewProps = {
  onOpen: () => void
}

/** Статичный превью-вид карты до подключения 2ГИС. */
export function MapPreview({ onOpen }: MapPreviewProps) {
  return (
    <button
      type="button"
      className="map-preview"
      onClick={onOpen}
      aria-label="Открыть карту партнёров"
    >
      <div className="map-preview__canvas" aria-hidden="true">
        <span className="map-preview__river" />
        <span className="map-preview__block map-preview__block--a" />
        <span className="map-preview__block map-preview__block--b" />
        <span className="map-preview__block map-preview__block--c" />
        {PLACES.map((place, index) => (
          <span
            key={place.id}
            className={`map-preview__pin-wrap map-preview__pin--${index}`}
            title={place.title}
          >
            <MapMarker tone="partner" />
          </span>
        ))}
      </div>
      <span className="map-preview__caption">Якутск · партнёры</span>
    </button>
  )
}
