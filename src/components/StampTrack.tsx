import { Icon } from '../icons'
import './StampTrack.css'

type StampTrackProps = {
  filled: number
  required: number
  label?: string
}

export function StampTrack({ filled, required, label }: StampTrackProps) {
  const stamps = Array.from({ length: required }, (_, index) => index < filled)

  return (
    <div
      className="stamp-track"
      role="img"
      aria-label={label ?? `Отметок: ${filled} из ${required}`}
    >
      {stamps.map((isFilled, index) => (
        <span
          key={index}
          className={`stamp-track__cup${isFilled ? ' is-filled' : ''}`}
          aria-hidden="true"
        >
          <Icon
            name="coffee"
            size={18}
            className="stamp-track__icon"
            tone={isFilled ? 'inherit' : 'inactive'}
          />
        </span>
      ))}
    </div>
  )
}
