import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type PointerEvent,
} from 'react'

/** Сколько нужно протянуть вниз (px) или с какой скоростью (px/ms), чтобы закрыть. */
const DISMISS_DISTANCE = 96
const DISMISS_VELOCITY = 0.55

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  )
}

type DragState = {
  pointerId: number
  startY: number
  lastY: number
  lastT: number
  velocity: number
}

/**
 * Поведение нижней шторки как в iOS: свайп вниз за «ручку», резинка при
 * протягивании вверх, пружинный возврат и анимация закрытия перед onClose.
 */
export function useSheetDismiss(onClose: () => void) {
  const [closing, setClosing] = useState(false)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<DragState | null>(null)
  const closeTimerRef = useRef<number | null>(null)

  const finishClose = useCallback(() => {
    if (closeTimerRef.current === null) return
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = null
    setClosing(false)
    setOffset(0)
    onClose()
  }, [onClose])

  const requestClose = useCallback(() => {
    if (prefersReducedMotion()) {
      onClose()
      return
    }
    if (closeTimerRef.current !== null) return
    setClosing(true)
    // Страховка, если animationend не придёт (фоновая вкладка, display: none).
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = 0
      finishClose()
    }, 420)
  }, [onClose, finishClose])

  // Шторку убрали извне (смена вкладки) — не вызываем onClose задним числом.
  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    },
    [],
  )

  const onAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) return
      if (event.animationName === 'sheet-down') finishClose()
    },
    [finishClose],
  )

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    // Не перехватываем нажатия на кнопки внутри зоны захвата.
    if ((event.target as HTMLElement).closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastT: event.timeStamp,
      velocity: 0,
    }
    setDragging(true)
  }, [])

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dt = Math.max(1, event.timeStamp - drag.lastT)
    drag.velocity = (event.clientY - drag.lastY) / dt
    drag.lastY = event.clientY
    drag.lastT = event.timeStamp
    const raw = event.clientY - drag.startY
    // Вниз — 1:1, вверх — «резинка».
    setOffset(raw >= 0 ? raw : -Math.sqrt(-raw) * 2.2)
  }, [])

  const finishDrag = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== event.pointerId) return
      dragRef.current = null
      setDragging(false)
      const distance = event.clientY - drag.startY
      if (distance > DISMISS_DISTANCE || drag.velocity > DISMISS_VELOCITY) {
        requestClose()
        return
      }
      setOffset(0)
    },
    [requestClose],
  )

  const panelStyle: CSSProperties | undefined =
    offset !== 0 || dragging
      ? {
          transform: `translate3d(0, ${offset}px, 0)`,
          transition: dragging ? 'none' : 'transform 420ms var(--ease-bounce)',
        }
      : undefined

  return {
    closing,
    requestClose,
    panelStyle,
    onAnimationEnd,
    grabHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
  }
}
