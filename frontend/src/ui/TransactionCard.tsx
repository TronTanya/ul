import { Icon } from '../icons'
import { Icon3D, type Icon3DName } from './Icon3D'
import './TransactionCard.css'

type TransactionCardProps = {
  title: string
  placeTitle?: string | null
  amountLabel?: string | null
  timeLabel?: string | null
  emptyLabel?: string
  /** Объёмная иконка категории места (макет «14 Ребёнок»). */
  icon3d?: Icon3DName
  onClick?: () => void
}

export function TransactionCard({
  title,
  placeTitle,
  amountLabel,
  timeLabel,
  emptyLabel,
  icon3d,
  onClick,
}: TransactionCardProps) {
  const hasData = Boolean(placeTitle && amountLabel)

  return (
    <button
      type="button"
      className="ui-transaction-card"
      onClick={onClick}
    >
      <div className="ui-transaction-card__top">
        <h2 className="ui-transaction-card__title">{title}</h2>
      </div>

      {hasData ? (
        <div className="ui-transaction-card__row">
          {icon3d ? <Icon3D name={icon3d} size={40} /> : null}
          <span className="ui-transaction-card__info">
            <span className="ui-transaction-card__place">{placeTitle}</span>
            {timeLabel ? (
              <span className="ui-transaction-card__time">{timeLabel}</span>
            ) : null}
          </span>
          <span className="ui-transaction-card__amount">{amountLabel}</span>
        </div>
      ) : (
        <p className="ui-transaction-card__empty">
          {emptyLabel ?? 'Покупок пока нет'}
        </p>
      )}

      <Icon
        name="chevron-right"
        size={18}
        tone="inactive"
        className="ui-transaction-card__chevron"
      />
    </button>
  )
}
