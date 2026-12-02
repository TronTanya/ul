import { useState } from 'react'
import './StampTrack.css'

type StampTrackProps = {
  filled: number
  required: number
  label?: string
}

export function StampTrack({ filled, required, label }: StampTrackProps) {
  const stamps = Array.from({ length: required }, (_, index) => index < filled)

  // Какие отметки появились с прошлого рендера — им проигрываем «штамп».
  const [seen, setSeen] = useState({ filled, freshFrom: filled })
  if (seen.filled !== filled) {
    setSeen({ filled, freshFrom: filled > seen.filled ? seen.filled : filled })
  }

  return (
    <div
      className="stamp-track"
      role="img"
      aria-label={label ?? `Отметок: ${filled} из ${required}`}
    >
      {stamps.map((isFilled, index) => (
        <span
          key={index}
          className={[
            'stamp-track__cup',
            isFilled ? 'is-filled' : '',
            isFilled && index >= seen.freshFrom ? 'is-fresh' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={
            isFilled && index >= seen.freshFrom
              ? { animationDelay: `${(index - seen.freshFrom) * 90}ms` }
              : undefined
          }
          aria-hidden="true"
        >
          <img
            className="stamp-track__coin"
            src={isFilled ? '/figma/stamp-filled.svg' : '/figma/stamp-empty.svg'}
            alt=""
            width={44}
            height={49}
            draggable={false}
          />
        </span>
      ))}
    </div>
  )
}
