import './MapMarker.css'

type MapMarkerTone = 'partner' | 'user' | 'selected'

type MapMarkerProps = {
  tone?: MapMarkerTone
  label?: string
  className?: string
}

/** UI map pin for previews and static maps — not MapGL runtime markers. */
export function MapMarker({
  tone = 'partner',
  label,
  className = '',
}: MapMarkerProps) {
  return (
    <span
      className={['ui-map-marker', `ui-map-marker--${tone}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-hidden={label ? undefined : true}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
        <path
          d="M12 21s6.25-5.2 6.25-10A6.25 6.25 0 1 0 5.75 11c0 4.8 6.25 10 6.25 10Z"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="12"
          cy="10.75"
          r="2.15"
          stroke="currentColor"
          strokeWidth="1.85"
        />
      </svg>
    </span>
  )
}
