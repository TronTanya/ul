import { isDiscountPlace } from '@shared/data/catalog'
import type { Place, PlaceCategory } from '@shared/data/types'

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

/** Pin of a family quest place: violet with a white star — «здесь квест». */
function questPin(fill: string): string {
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="60" viewBox="0 0 48 60" fill="none">
  <path fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"
    d="M24 3.5c9.94 0 18 8.06 18 18 0 12.75-18 33-18 33S6 34.25 6 21.5C6 11.56 14.06 3.5 24 3.5Z"/>
  <path fill="#FFFFFF" d="M24 12.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L24 26l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>
</svg>`)
}

const GREEN_PIN = partnerPin('#1F9F39')
const QUEST_PIN = questPin('#7B5BD6')

export const CATEGORY_MARKER_ICON: Record<PlaceCategory, string> = {
  cafe: GREEN_PIN,
  bakery: GREEN_PIN,
  shop: GREEN_PIN,
  museum: QUEST_PIN,
  theatre: QUEST_PIN,
  park: QUEST_PIN,
}

/** Partner discount pin: orange, the discount size written inside («10%»). */
function discountPin(label: string): string {
  const text = label.replace(/[−-]/g, '').trim().slice(0, 4) || '%'
  const size = text.length > 3 ? 11 : 13
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="60" viewBox="0 0 48 60" fill="none">
  <path fill="#FF7A00" stroke="#FFFFFF" stroke-width="2.5"
    d="M24 3.5c9.94 0 18 8.06 18 18 0 12.75-18 33-18 33S6 34.25 6 21.5C6 11.56 14.06 3.5 24 3.5Z"/>
  <circle cx="24" cy="21.5" r="12.5" fill="#FFFFFF"/>
  <text x="24" y="${21.5 + size * 0.36}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif"
    font-size="${size}" font-weight="700" fill="#E86400">${text}</text>
</svg>`)
}

const discountPins = new Map<string, string>()

/** Icon for a place: discounts get their own orange pin with the percent. */
export function markerIconFor(place: Place): string {
  if (isDiscountPlace(place)) {
    let icon = discountPins.get(place.offerLabel)
    if (!icon) {
      icon = discountPin(place.offerLabel)
      discountPins.set(place.offerLabel, icon)
    }
    return icon
  }
  return CATEGORY_MARKER_ICON[place.category]
}

export const USER_MARKER_ICON = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
  <circle cx="26" cy="26" r="24" fill="#00ACED" fill-opacity="0.22"/>
  <circle cx="26" cy="26" r="11" fill="#0087CD" stroke="#FFFFFF" stroke-width="3"/>
</svg>`)

export const MARKER_SIZE: [number, number] = [40, 50]
export const MARKER_HOVER_SIZE: [number, number] = [46, 58]
export const MARKER_ANCHOR: [number, number] = [20, 50]
export const MARKER_HOVER_ANCHOR: [number, number] = [23, 58]
