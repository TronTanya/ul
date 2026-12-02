import type { ReactNode } from 'react'
import './BottomSheet.css'
import { useSheetDismiss } from './useSheetDismiss'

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
  const sheet = useSheetDismiss(onClose)
  if (!open) return null

  return (
    <div
      className={`ui-sheet${sheet.closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="ui-sheet__backdrop"
        aria-label="Закрыть"
        onClick={sheet.requestClose}
      />
      <div
        className="ui-sheet__panel"
        style={sheet.panelStyle}
        onAnimationEnd={sheet.onAnimationEnd}
      >
        <div className="ui-sheet__grab" aria-hidden="true" {...sheet.grabHandlers}>
          <span className="ui-sheet__handle" />
        </div>
        <header className="ui-sheet__header" {...sheet.grabHandlers}>
          <h2 id={titleId} className="ui-sheet__title">
            {title}
          </h2>
          <button
            type="button"
            className="ui-sheet__close"
            aria-label="Закрыть"
            onClick={sheet.requestClose}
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
