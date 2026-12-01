import type { ReactNode } from 'react'
import { Icon, type IconName } from '../icons'
import './StatusLabel.css'

type StatusTone = 'neutral' | 'success' | 'locked' | 'info' | 'demo'

type StatusLabelProps = {
  children: ReactNode
  tone?: StatusTone
  icon?: IconName
  className?: string
}

export function StatusLabel({
  children,
  tone = 'neutral',
  icon,
  className = '',
}: StatusLabelProps) {
  return (
    <span
      className={['ui-status', `ui-status--${tone}`, className]
        .filter(Boolean)
        .join(' ')}
    >
      {icon ? <Icon name={icon} size={14} className="ui-status__icon" /> : null}
      <span>{children}</span>
    </span>
  )
}
