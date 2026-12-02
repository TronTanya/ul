import type { ReactNode, SVGProps } from 'react'
import './Icon.css'

export type IconName =
  | 'home'
  | 'map'
  | 'rewards'
  | 'profile'
  | 'family'
  | 'coffee'
  | 'shopping'
  | 'food'
  | 'history'
  | 'settings'
  | 'search'
  | 'notifications'
  | 'biometric'
  | 'location'
  | 'favorite'
  | 'success'
  | 'locked'
  | 'arrow-left'
  | 'close'
  | 'chevron-down'
  | 'chevron-right'
  | 'check'
  | 'help'
  | 'logout'
  | 'flame'
  | 'info'
  | 'route'
  | 'refresh'
  | 'wifi-off'

type IconProps = {
  name: IconName
  size?: number
  /** inactive = graphite, active = brand green + slightly thicker stroke */
  tone?: 'inactive' | 'active' | 'inherit'
  className?: string
  title?: string
} & Omit<SVGProps<SVGSVGElement>, 'name' | 'children'>

const PATHS: Record<IconName, ReactNode> = {
  route: (
    <>
      <path d="M7 4.5v11a3 3 0 0 0 3 3h7" />
      <path d="m4.5 7 2.5-2.5L9.5 7" />
      <path d="m14.5 16 2.5 2.5-2.5 2.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M19 12a7 7 0 1 1-2.05-4.95" />
      <path d="M19 4.5v4h-4" />
    </>
  ),
  'wifi-off': (
    <>
      <path d="M4 4l16 16" />
      <path d="M8.5 16.2a5 5 0 0 1 7 0" />
      <path d="M5.2 12.8a9.6 9.6 0 0 1 4.3-2.5" />
      <path d="M14.6 10.4a9.6 9.6 0 0 1 4.2 2.4" />
      <path d="M2.3 9.4a14 14 0 0 1 3.9-2.6" />
      <path d="M10.6 6.1A14 14 0 0 1 21.7 9.4" />
      <path d="M12 19.5h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 7.75v5.5" />
      <path d="M12 16.25h.01" />
    </>
  ),
  home: (
    <>
      <path d="M4.5 10.5 12 4.5l7.5 6" />
      <path d="M6.5 9.75V19a1 1 0 0 0 1 1h3.25v-5.25h2.5V20H16.5a1 1 0 0 0 1-1V9.75" />
    </>
  ),
  map: (
    <>
      <path d="M12 21s6.5-5.35 6.5-10.25A6.5 6.5 0 0 0 5.5 10.75C5.5 15.65 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.25" />
    </>
  ),
  rewards: (
    <>
      <path d="M5.5 10.5h13v9.25a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-9.25Z" />
      <path d="M4.75 7.25h14.5v3.25H4.75z" />
      <path d="M12 7.25v13.5" />
      <path d="M12 7.25c-1.8 0-3.25-1.1-3.25-2.45S10.2 2.5 12 4.6c1.8-2.1 3.25-.75 3.25 0.2S13.8 7.25 12 7.25Z" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="3.25" />
      <path d="M5.5 19.25c.85-3.1 3.2-4.75 6.5-4.75s5.65 1.65 6.5 4.75" />
    </>
  ),
  family: (
    <>
      <circle cx="8.25" cy="8" r="2.5" />
      <path d="M3.75 19c.65-2.55 2.35-3.9 4.5-3.9s3.85 1.35 4.5 3.9" />
      <circle cx="15.75" cy="8.25" r="2.35" />
      <path d="M12.1 19c.55-2.2 2.05-3.4 3.85-3.4 1.95 0 3.5 1.35 4.15 3.4" />
    </>
  ),
  coffee: (
    <>
      <path d="M6.5 9.5h9.5v6.25a3.25 3.25 0 0 1-3.25 3.25H9.75A3.25 3.25 0 0 1 6.5 15.75V9.5Z" />
      <path d="M16 10.5h1.75a2.75 2.75 0 0 1 0 5.5H16" />
      <path d="M9 5.75c.35.7.35 1.4 0 2.1M12 5.75c.35.7.35 1.4 0 2.1" />
      <path d="M7.5 20.5h9" />
    </>
  ),
  shopping: (
    <>
      <path d="M7 8.5h10l-.85 10.25a1.5 1.5 0 0 1-1.5 1.35H9.35a1.5 1.5 0 0 1-1.5-1.35L7 8.5Z" />
      <path d="M9.25 8.5V7.25A2.75 2.75 0 0 1 12 4.5a2.75 2.75 0 0 1 2.75 2.75V8.5" />
    </>
  ),
  food: (
    <>
      <path d="M7 4.5v6.25c0 1.1.7 1.75 1.6 1.75H9.1V19.5" />
      <path d="M5.75 4.5v4.25M8.25 4.5v4.25" />
      <path d="M15.25 4.5c1.7 0 2.75 1.2 2.75 3.1S16.95 10.7 15.25 10.7V19.5" />
    </>
  ),
  history: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3.25 2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="2.75" />
      <path d="M12 3.5v2.35M12 18.15v2.35M4.35 6.35l1.65 1.65M17.95 16.0l1.7 1.7M3.5 12h2.35M18.15 12H20.5M4.35 17.65l1.65-1.65M17.95 8l1.7-1.7" />
      <circle cx="12" cy="12" r="7.25" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M16.25 16.25 20 20" />
    </>
  ),
  notifications: (
    <>
      <path d="M6.5 16.25h11" />
      <path d="M7.25 16.25V10.5a4.75 4.75 0 1 1 9.5 0v5.75" />
      <path d="M10.25 16.25a1.75 1.75 0 0 0 3.5 0" />
      <path d="M12 4.25V5.5" />
    </>
  ),
  biometric: (
    <>
      <path d="M5 8.25V5.75A1.25 1.25 0 0 1 6.25 4.5H8.75" />
      <path d="M16 4.5h2.25A1.25 1.25 0 0 1 19.5 5.75V8.25" />
      <path d="M19.5 15.75v2.5A1.25 1.25 0 0 1 18.25 19.5H16" />
      <path d="M8.75 19.5H6.25A1.25 1.25 0 0 1 5 18.25v-2.5" />
      <circle cx="12" cy="11" r="2.1" />
      <path d="M8.75 15.35c.9-1.2 2.05-1.8 3.25-1.8s2.35.6 3.25 1.8" />
    </>
  ),
  location: (
    <path d="M12 20.25 5.5 6.75l14 5.1-6.35 1.55L12 20.25Z" />
  ),
  favorite: (
    <path d="M12 19.25s-6.5-4.1-6.5-8.35A3.65 3.65 0 0 1 12 8.1a3.65 3.65 0 0 1 6.5 2.8c0 4.25-6.5 8.35-6.5 8.35Z" />
  ),
  success: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="m8.25 12.1 2.5 2.5 5-5.25" />
    </>
  ),
  locked: (
    <>
      <rect x="6.25" y="10.5" width="11.5" height="9" rx="1.5" />
      <path d="M8.75 10.5V8.35a3.25 3.25 0 0 1 6.5 0V10.5" />
      <path d="M12 13.5v2.5" />
    </>
  ),
  'arrow-left': <path d="M19 12H5m6-7-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  'chevron-down': <path d="m7 9.5 5 5 5-5" />,
  'chevron-right': <path d="m9.5 6.5 5 5.5-5 5.5" />,
  check: <path d="m5.5 12.25 4.25 4.25L18.5 7.5" />,
  flame: (
    <path d="M12 20.25c-3.6 0-6-2.45-6-5.55 0-2.7 1.75-4.45 3.2-6.1.95-1.05 1.65-2.05 1.7-3.35 2.3 1.25 3.75 3.35 3.55 5.6.7-.4 1.25-1.15 1.45-2 1.35 1.45 2.05 3.35 2.05 5.3 0 3.55-2.55 6.1-5.95 6.1Z" />
  ),
  logout: (
    <>
      <path d="M10.5 5.5H7.25A1.75 1.75 0 0 0 5.5 7.25v9.5c0 .97.78 1.75 1.75 1.75h3.25" />
      <path d="m14.5 8.25 3.75 3.75-3.75 3.75" />
      <path d="M18.25 12H10" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9.75 9.6a2.35 2.35 0 1 1 3.55 2.05c-.7.4-1.3.85-1.3 1.85" />
      <path d="M12 17.1h.01" />
    </>
  ),
}

export function Icon({
  name,
  size = 24,
  tone = 'inherit',
  className = '',
  title,
  ...rest
}: IconProps) {
  const toneClass =
    tone === 'active'
      ? ' icon--active'
      : tone === 'inactive'
        ? ' icon--inactive'
        : ''

  return (
    <svg
      className={`icon${toneClass}${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <g
        stroke="currentColor"
        strokeWidth={tone === 'active' ? 2 : 1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      >
        {PATHS[name]}
      </g>
    </svg>
  )
}
