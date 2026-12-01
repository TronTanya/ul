import type { ReactNode } from 'react'
import './BottomSheet.css'

type BottomSheetProps = {
  open: boolean
  title: string
  titleId: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function BottomSheet({
  open,
  title,
  titleId,
  onClose,
  children,
  footer,
}: BottomSheetProps) {
  if (!open) return null

  return (
    <div
      className="ui-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="ui-sheet__backdrop"
        aria-label="Закрыть"
        onClick={onClose}
      />
      <div className="ui-sheet__panel">
        <header className="ui-sheet__header">
          <h2 id={titleId} className="ui-sheet__title">
            {title}
          </h2>
          <button
            type="button"
            className="ui-sheet__close"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className="ui-sheet__body">{children}</div>
        {footer ? <div className="ui-sheet__footer">{footer}</div> : null}
      </div>
    </div>
  )
}
