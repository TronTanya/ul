import { Button } from '../ui'
import type { Place } from '../data/types'
import './PlaceCard.css'

type PlaceCardProps = {
  place: Place
  distanceLabel: string
  onClose: () => void
  onRoute: (place: Place) => void
  onDetails?: (place: Place) => void
  /** Подпись вторичной кнопки (по умолчанию «Подробнее»). */
  detailsLabel?: string
}

export function PlaceCard({
  place,
  distanceLabel,
  onClose,
  onRoute,
  onDetails,
  detailsLabel = 'Подробнее',
}: PlaceCardProps) {
  return (
    <aside
      className="place-card"
      role="dialog"
      aria-modal="false"
      aria-labelledby={`place-card-title-${place.id}`}
    >
      <div className="place-card__handle" aria-hidden="true" />

      <div className="place-card__media">
        <img
          className="place-card__photo"
          src={place.photoSrc}
          alt={place.photoAlt}
          width={640}
          height={360}
          decoding="async"
        />
        <button
          type="button"
          className="place-card__close"
          aria-label="Закрыть карточку места"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="place-card__body">
        <div className="place-card__heading">
          <h2
            id={`place-card-title-${place.id}`}
            className="place-card__title"
          >
            {place.title}
          </h2>
          <p className="place-card__distance">{distanceLabel}</p>
        </div>

        <p className="place-card__reward">{place.offerLabel}</p>
        <p className="place-card__meta">{place.address}</p>

        <div className="place-card__actions">
          <Button fullWidth onClick={() => onRoute(place)}>
            Построить маршрут
          </Button>
          {onDetails ? (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => onDetails(place)}
            >
              {detailsLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </aside>
  )
}
