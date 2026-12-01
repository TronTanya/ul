import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon } from '../icons'
import './Button.css'

type ButtonVariant = 'primary' | 'secondary' | 'tertiary'

type ButtonProps = {
  variant?: ButtonVariant
  children: ReactNode
  fullWidth?: boolean
  withArrow?: boolean
} & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({
  variant = 'primary',
  children,
  fullWidth = false,
  withArrow = variant === 'tertiary',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'ui-btn',
        `ui-btn--${variant}`,
        fullWidth ? 'ui-btn--full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <span className="ui-btn__label">{children}</span>
      {withArrow && variant === 'tertiary' ? (
        <Icon name="chevron-right" size={18} className="ui-btn__arrow" />
      ) : null}
    </button>
  )
}
