import { Icon } from '../../icons'
import type { ReactNode } from 'react'
import './FamilyDetailShell.css'

type FamilyDetailShellProps = {
  title: string
  titleId: string
  onBack: () => void
  children: ReactNode
}

export function FamilyDetailShell({
  title,
  titleId,
  onBack,
  children,
}: FamilyDetailShellProps) {
  return (
    <section className="family-detail" aria-labelledby={titleId}>
      <header className="family-detail__header">
        <button
          type="button"
          className="family-detail__back"
          onClick={onBack}
          aria-label="Назад к семье"
        >
          <Icon name="arrow-left" size={18} />
          Назад
        </button>
      </header>
      <h1 id={titleId} className="family-detail__title">
        {title}
      </h1>
      {children}
    </section>
  )
}
