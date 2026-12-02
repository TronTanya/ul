import './Icon3D.css'

/** Объёмные иконки из макета Figma «Улыбка» (public/figma). */
export type Icon3DName =
  | 'coffee'
  | 'food'
  | 'shopping'
  | 'museum'
  | 'family'
  | 'clock'
  | 'gift'
  | 'help'

type Icon3DProps = {
  name: Icon3DName
  /** Сторона плитки, px. В макете — 44. */
  size?: number
  className?: string
}

/** Цвет плитки под иконкой — из макета. */
const TILE_TONE: Record<Icon3DName, string> = {
  coffee: 'green',
  food: 'blue',
  shopping: 'yellow',
  museum: 'mint',
  family: 'green',
  clock: 'green',
  gift: 'green',
  help: 'green',
}

export function Icon3D({ name, size = 44, className = '' }: Icon3DProps) {
  return (
    <span
      className={['icon-3d', `icon-3d--${TILE_TONE[name]}`, className]
        .filter(Boolean)
        .join(' ')}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img
        className="icon-3d__img"
        src={`/figma/icon3d-${name}.svg`}
        alt=""
        decoding="async"
        draggable={false}
      />
    </span>
  )
}
