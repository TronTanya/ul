import { Icon } from '../icons'
import './TransactionCard.css'

type TransactionCardProps = {
  title: string
  placeTitle?: string | null
  amountLabel?: string | null
  timeLabel?: string | null
  emptyLabel?: string
  onClick?: () => void
}

export function TransactionCard({
  title,
  placeTitle,
  amountLabel,
  timeLabel,
  emptyLabel,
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
          <span className="ui-transaction-card__place">{placeTitle}</span>
          <span className="ui-transaction-card__amount">{amountLabel}</span>
          {timeLabel ? (
            <span className="ui-transaction-card__time">{timeLabel}</span>
          ) : null}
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
