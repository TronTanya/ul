import type { ReactNode } from 'react'
import { Icon, type IconName } from '../icons'
import './ProfileMenuItem.css'

type ProfileMenuItemProps = {
  label: string
  icon?: IconName
  meta?: ReactNode
  onClick?: () => void
  className?: string
}

export function ProfileMenuItem({
  label,
  icon,
  meta,
  onClick,
  className = '',
}: ProfileMenuItemProps) {
  return (
    <button
      type="button"
      className={['ui-menu-item', className].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      {icon ? (
        <span className="ui-menu-item__icon" aria-hidden="true">
          <Icon name={icon} tone="inactive" />
        </span>
      ) : null}
      <span className="ui-menu-item__body">
        <span className="ui-menu-item__label">{label}</span>
        {meta ? <span className="ui-menu-item__meta">{meta}</span> : null}
      </span>
      <Icon name="chevron-right" size={18} tone="inactive" />
    </button>
  )
}
