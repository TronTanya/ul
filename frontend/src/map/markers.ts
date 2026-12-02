import type { PlaceCategory } from '@shared/data/types'

function svgUrl(svg: string): string {
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
}

/** Minimal navigation pin — readable at city zoom, no decorative glyphs. */
function partnerPin(fill: string): string {
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="60" viewBox="0 0 48 60" fill="none">
  <path fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"
    d="M24 3.5c9.94 0 18 8.06 18 18 0 12.75-18 33-18 33S6 34.25 6 21.5C6 11.56 14.06 3.5 24 3.5Z"/>
  <circle cx="24" cy="21.5" r="6.25" fill="#FFFFFF"/>
</svg>`)
}

const GREEN_PIN = partnerPin('#1F9F39')
const BLUE_PIN = partnerPin('#0087CD')

export const CATEGORY_MARKER_ICON: Record<PlaceCategory, string> = {
  cafe: GREEN_PIN,
  bakery: GREEN_PIN,
  shop: GREEN_PIN,
  museum: BLUE_PIN,
}

export const USER_MARKER_ICON = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
  <circle cx="26" cy="26" r="24" fill="#00ACED" fill-opacity="0.22"/>
  <circle cx="26" cy="26" r="11" fill="#0087CD" stroke="#FFFFFF" stroke-width="3"/>
</svg>`)

export const MARKER_SIZE: [number, number] = [40, 50]
export const MARKER_HOVER_SIZE: [number, number] = [46, 58]
export const MARKER_ANCHOR: [number, number] = [20, 50]
export const MARKER_HOVER_ANCHOR: [number, number] = [23, 58]
