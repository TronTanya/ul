import type { ReactNode } from 'react'
import { StatusLabel } from './StatusLabel'
import './RewardCard.css'

type RewardCardProps = {
  title: string
  imageSrc: string
  imageAlt?: string
  earned: boolean
  progressLabel?: string | null
  onClick?: () => void
  children?: ReactNode
}

export function RewardCard({
  title,
  imageSrc,
  imageAlt = '',
  earned,
  progressLabel,
  onClick,
}: RewardCardProps) {
  const statusText = earned ? 'Получен' : 'Закрыт'

  return (
    <button
      type="button"
      className={`ui-reward-card${earned ? ' is-earned' : ''}`}
      onClick={onClick}
      aria-label={`${title}: ${statusText}. Открыть подробности`}
    >
      <img
        className="ui-reward-card__art"
        src={imageSrc}
        alt={imageAlt}
        width={88}
        height={88}
      />
      <span className="ui-reward-card__body">
        <StatusLabel
          tone={earned ? 'success' : 'locked'}
          icon={earned ? 'success' : 'locked'}
        >
          {statusText}
        </StatusLabel>
        <span className="ui-reward-card__title">{title}</span>
        {!earned && progressLabel ? (
          <span className="ui-reward-card__progress">{progressLabel}</span>
        ) : null}
      </span>
    </button>
  )
}
