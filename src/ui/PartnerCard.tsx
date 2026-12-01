import type { ReactNode } from 'react'
import './PartnerCard.css'

type PartnerCardProps = {
  title: string
  offer: string
  meta: string
  selected?: boolean
  onClick?: () => void
  trailing?: ReactNode
}

export function PartnerCard({
  title,
  offer,
  meta,
  selected = false,
  onClick,
  trailing,
}: PartnerCardProps) {
  const className = [
    'ui-partner-card',
    selected ? 'is-selected' : '',
    onClick ? 'is-interactive' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const body = (
    <>
      <div className="ui-partner-card__top">
        <h3 className="ui-partner-card__title">{title}</h3>
        {trailing}
      </div>
      <p className="ui-partner-card__offer">{offer}</p>
      <p className="ui-partner-card__meta">{meta}</p>
    </>
  )

  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick}>
        {body}
      </button>
    )
  }

  return <article className={className}>{body}</article>
}
