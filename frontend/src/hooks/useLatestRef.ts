import { useLayoutEffect, useRef } from 'react'

/**
 * Ref, который всегда хранит последнее значение (обычно колбэк из props).
 * Обновляется после рендера, а не во время него — так требует React.
 */
export function useLatestRef<T>(value: T) {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}
