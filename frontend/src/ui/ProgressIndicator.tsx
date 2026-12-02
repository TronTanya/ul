import type { ReactNode } from 'react'
import './ProgressIndicator.css'

type ProgressIndicatorProps = {
  value: number
  max: number
  label?: string
  children?: ReactNode
  className?: string
}

export function ProgressIndicator({
  value,
  max,
  label,
  children,
  className = '',
}: ProgressIndicatorProps) {
  const safeMax = Math.max(1, max)
  const clamped = Math.max(0, Math.min(value, safeMax))
  const percent = Math.round((clamped / safeMax) * 100)

  return (
    <div
      className={['ui-progress', className].filter(Boolean).join(' ')}
      role="group"
      aria-label={label ?? `Прогресс: ${clamped} из ${safeMax}`}
    >
      <div className="ui-progress__head">
        <p className="ui-progress__value" aria-hidden="true">
          {clamped}
          <span className="ui-progress__sep">/</span>
          {safeMax}
        </p>
        <p className="ui-progress__percent">{percent}%</p>
      </div>
      <div
        className="ui-progress__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
      >
        <span
          className="ui-progress__fill"
          style={{ width: `${percent}%` }}
        />
      </div>
      {children}
    </div>
  )
}
