import { PLACES } from '@shared/data/catalog'
import { Button } from '../ui'
import { MapPreview } from './MapPreview'
import './MapTeaserCard.css'

type MapTeaserCardProps = {
  onOpenMap: () => void
}

export function MapTeaserCard({ onOpenMap }: MapTeaserCardProps) {
  return (
    <article className="map-teaser brand-promo">
      <div className="map-teaser__top">
        <h2 className="map-teaser__title">Где оплатить улыбкой</h2>
      </div>

      <p className="map-teaser__text">
        Найдите партнёров в Якутске: кафе, музей и терминалы «Оплата улыбкой».
      </p>

      <MapPreview onOpen={onOpenMap} />

      <p className="map-teaser__meta">{PLACES.length} точки на карте</p>

      <Button fullWidth onClick={onOpenMap} className="map-teaser__cta">
        Открыть карту
      </Button>
    </article>
  )
}
