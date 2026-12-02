import { COFFEE_PROGRAM, getPlaceById } from '@shared/data/catalog'
import { useAppState } from '../state/AppStateProvider'
import { Button, ProgressIndicator } from '../ui'
import { StampTrack } from './StampTrack'
import './CoffeeCard.css'

type CoffeeCardProps = {
  onOpen: () => void
  compact?: boolean
}

export function CoffeeCard({ onOpen, compact = false }: CoffeeCardProps) {
  const place = getPlaceById(COFFEE_PROGRAM.placeId)
  const {
    coffeeStamps,
    coffeeRequired,
    coffeeLabel,
    readyCoupon,
  } = useAppState()

  return (
    <article
      className={`coffee-card${compact ? ' coffee-card--compact' : ''}${readyCoupon ? ' brand-promo brand-promo--reward' : ''}`}
    >
      <div className="coffee-card__top">
        <div>
          <h2 className="coffee-card__title">{COFFEE_PROGRAM.title}</h2>
          <p className="coffee-card__partner">{place?.title}</p>
        </div>
      </div>

      <p className="coffee-card__rule">{COFFEE_PROGRAM.ruleLabel}</p>

      {readyCoupon ? (
        <p className="coffee-card__progress-label">Купон готов</p>
      ) : (
        <ProgressIndicator
          value={coffeeStamps}
          max={coffeeRequired}
          label={`Отметок: ${coffeeStamps} из ${coffeeRequired}, ${coffeeLabel}`}
        >
          <StampTrack
            filled={coffeeStamps}
            required={coffeeRequired}
            label={coffeeLabel}
          />
        </ProgressIndicator>
      )}

      <div className="coffee-card__footer">
        <p className="coffee-card__progress-label">
          {readyCoupon ? 'Можно погасить на кассе' : coffeeLabel}
        </p>
        <Button onClick={onOpen}>Открыть</Button>
      </div>
    </article>
  )
}
