/** Пресеты камеры — координаты всегда [longitude, latitude] для MapGL. */

export type CameraPreset = {
  id: 'yakutsk'
  label: string
  center: [number, number]
  zoom: number
}

export const CAMERA_YAKUTSK: CameraPreset = {
  id: 'yakutsk',
  label: 'Якутск',
  /** Центр ближе к Лене и центру — читаемые улицы и набережная. */
  center: [129.735, 62.03],
  zoom: 13.6,
}

export function getMapKey(): string {
  return (import.meta.env.VITE_2GIS_MAP_KEY ?? '').trim()
}

export function supportsWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    )
  } catch {
    return false
  }
}
