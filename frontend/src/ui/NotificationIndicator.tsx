import { Icon } from '../icons'
import './NotificationIndicator.css'

type NotificationIndicatorProps = {
  count?: number
  label?: string
  onClick?: () => void
  className?: string
}

export function NotificationIndicator({
  count = 0,
  label = 'Уведомления',
  onClick,
  className = '',
}: NotificationIndicatorProps) {
  const showBadge = count > 0

  return (
    <button
      type="button"
      className={['ui-notify', showBadge ? 'ui-notify--ring' : '', className]
        .filter(Boolean)
        .join(' ')}
      aria-label={
        showBadge ? `${label}: ${count} новых` : label
      }
      onClick={onClick}
    >
      {/* key: при новом уведомлении иконка пересоздаётся и «звякает». */}
      <span key={`icon-${count}`} className="ui-notify__icon">
        <Icon name="notifications" tone="inactive" />
      </span>
      {showBadge ? (
        <span key={`badge-${count}`} className="ui-notify__badge" aria-hidden="true">
          {count > 9 ? '9+' : count}
        </span>
      ) : null}
    </button>
  )
}
