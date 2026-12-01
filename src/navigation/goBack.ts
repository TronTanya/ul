/** Безопасный возврат: сначала history.back(), иначе fallback. */
export function goBackInApp(
  stateKey: 'ulybkaCoffee' | 'ulybkaFamily' | 'ulybkaPlace' | 'ulybkaBadgeDetail',
  fallback: () => void,
): void {
  const state = window.history.state as Record<string, unknown> | null
  if (state && state[stateKey] != null) {
    window.history.back()
    return
  }
  fallback()
}
