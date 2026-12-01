import {
  BADGE_FIRST_SIP_ID,
  COFFEE_PROGRAM,
  PLACE_BAKERY_ID,
} from '../data/catalog'
import {
  createInitialDistrictProgress,
  creditDistrictVenue,
  formatDistrictCreditNote,
} from './districtLogic'
import { createDemoCashierCode, createId } from './ids'
import { createInitialQuestProgress, hasBadge } from './questLogic'
import type {
  AppProgress,
  CoffeeCoupon,
  CoffeeCycle,
  CoffeeMutationResult,
  CoffeePaymentEvent,
  CoffeeRedeemEvent,
  CoffeeState,
  EarnedBadge,
} from './progressTypes'
import { PROGRESS_VERSION } from './progressTypes'

export const DEMO_PRESET_STAMPS = 4
export const DEMO_PRESET_EVENT_PREFIX = 'demo-preset-stamp'
export const DEMO_PRESET_FIRST_SIP_EVENT_ID = 'demo-preset-first-sip'

export function createEmptyCycle(): CoffeeCycle {
  return {
    id: createId('cycle'),
    stamps: 0,
    stampEventIds: [],
    activeCouponId: null,
  }
}

/** Fresh install: mid-cycle progress for the loyalty dashboard (4 of 6). */
const INITIAL_HOME_STAMPS = 4

export function createInitialCoffeeState(): CoffeeState {
  const cycle = createEmptyCycle()
  const stampEventIds: string[] = []
  for (let i = 1; i <= INITIAL_HOME_STAMPS; i += 1) {
    stampEventIds.push(`seed-stamp-${cycle.id}-${i}`)
  }
  cycle.stamps = INITIAL_HOME_STAMPS
  cycle.stampEventIds = stampEventIds
  return {
    cycle,
    coupons: [],
    demoPresetApplied: false,
    mainCycleSnapshot: null,
  }
}

export function createInitialProgress(): AppProgress {
  return {
    version: PROGRESS_VERSION,
    processedEventIds: [],
    coffee: createInitialCoffeeState(),
    quest: createInitialQuestProgress(),
    district: createInitialDistrictProgress(),
    badges: [],
  }
}

function cloneProgress(state: AppProgress): AppProgress {
  return structuredClone(state)
}

function hasProcessed(state: AppProgress, eventId: string): boolean {
  return state.processedEventIds.includes(eventId)
}

function markProcessed(state: AppProgress, eventId: string): void {
  if (!state.processedEventIds.includes(eventId)) {
    state.processedEventIds.push(eventId)
  }
}

function getActiveCoupon(state: AppProgress): CoffeeCoupon | null {
  const id = state.coffee.cycle.activeCouponId
  if (!id) return null
  return state.coffee.coupons.find((coupon) => coupon.id === id) ?? null
}

function clearDemoFlags(state: AppProgress): void {
  state.coffee.demoPresetApplied = false
  state.coffee.mainCycleSnapshot = null
}

/**
 * Выдаёт «Первый глоток» один раз при первой подходящей покупке
 * (или в пресете). Возвращает true, если значок только что открыт.
 */
export function unlockFirstSipIfNeeded(
  state: AppProgress,
  eventId: string,
  at: string,
): boolean {
  if (hasBadge(state, BADGE_FIRST_SIP_ID)) return false
  const badge: EarnedBadge = {
    badgeId: BADGE_FIRST_SIP_ID,
    earnedAt: at,
    questId: null,
    eventId,
  }
  state.badges = [badge, ...state.badges]
  return true
}

export function getCoffeeProgressLabel(state: AppProgress): string {
  const { stamps } = state.coffee.cycle
  const required = COFFEE_PROGRAM.stampsRequired
  const active = getActiveCoupon(state)
  if (active?.status === 'ready') {
    return `Купон готов · ${stamps} из ${required}`
  }
  if (state.coffee.demoPresetApplied && stamps === DEMO_PRESET_STAMPS) {
    return `Пресет · ${stamps} из ${required}`
  }
  return `${stamps} из ${required}`
}

export function isEligibleCoffeePartner(placeId: string): boolean {
  return placeId === PLACE_BAKERY_ID
}

/**
 * Атомарно применяет результат покупки к актуальному состоянию.
 * Отказ, отмена, другой партнёр, неподходящий товар и повтор ID — без отметки.
 */
export function applyCoffeePayment(
  input: AppProgress,
  event: CoffeePaymentEvent,
): CoffeeMutationResult {
  const state = cloneProgress(input)

  if (hasProcessed(state, event.eventId)) {
    return {
      state,
      changed: false,
      message: 'Это событие уже обработано — повторная отметка не начисляется.',
    }
  }

  // ID события фиксируем даже при отказе/отмене, чтобы повтор не проходил снова.
  markProcessed(state, event.eventId)

  if (event.outcome === 'declined') {
    return {
      state,
      changed: true,
      message: 'Оплата отклонена. Отметка не начислена.',
    }
  }

  if (event.outcome === 'canceled') {
    return {
      state,
      changed: true,
      message: 'Оплата отменена. Отметка не начислена.',
    }
  }

  if (!event.eligibleItem) {
    return {
      state,
      changed: true,
      message: 'Напиток не подходит для программы отметок.',
    }
  }

  // Подходящая одобренная покупка у точки каталога — вклад в «Знатока района».
  // Пресет 4/6 сюда не попадает (отдельные ID без applyCoffeePayment).
  const district = creditDistrictVenue(
    state,
    event.placeId,
    event.eventId,
    event.at,
  )
  const districtNote = formatDistrictCreditNote(district)

  if (!isEligibleCoffeePartner(event.placeId)) {
    return {
      state,
      changed: true,
      message: `Другой партнёр — отметка «Мой кофе» не начисляется.${districtNote}`,
    }
  }

  const active = getActiveCoupon(state)
  if (active?.status === 'ready') {
    return {
      state,
      changed: true,
      message: `Сначала погасите купон «Седьмой кофе в подарок». Пока купон ждёт кассу, счётчик 6 из 6.${districtNote}`,
    }
  }

  const required = COFFEE_PROGRAM.stampsRequired
  if (state.coffee.cycle.stamps >= required) {
    return {
      state,
      changed: true,
      message: `Цикл уже заполнен.${districtNote}`,
    }
  }

  state.coffee.cycle.stamps += 1
  state.coffee.cycle.stampEventIds.push(event.eventId)
  clearDemoFlags(state)

  const unlockedFirstSip = unlockFirstSipIfNeeded(
    state,
    event.eventId,
    event.at,
  )
  const firstSipNote = unlockedFirstSip
    ? ' Значок «Первый глоток» получен.'
    : ''

  if (state.coffee.cycle.stamps < required) {
    return {
      state,
      changed: true,
      message: `Отметка начислена: ${state.coffee.cycle.stamps} из ${required}.${firstSipNote}${districtNote}`,
    }
  }

  // Шестая отметка и выдача купона — одно обновление.
  const coupon: CoffeeCoupon = {
    id: createId('coupon'),
    code: createDemoCashierCode(),
    title: COFFEE_PROGRAM.couponTitle,
    status: 'ready',
    cycleId: state.coffee.cycle.id,
    issuedAt: event.at,
    redeemedAt: null,
    issueEventId: event.eventId,
    redeemEventId: null,
  }
  state.coffee.coupons = [coupon, ...state.coffee.coupons]
  state.coffee.cycle.activeCouponId = coupon.id

  return {
    state,
    changed: true,
    message: `Купон готов: «${coupon.title}». Код для кассы: ${coupon.code}.${firstSipNote}${districtNote}`,
  }
}

/**
 * Явное погашение купона.
 * Отказ и отмена сохраняют активный купон и цикл 6 из 6.
 * Успех атомарно помечает купон использованным и сбрасывает цикл в 0 из 6.
 * Повтор ID погашения не трогает новый цикл.
 */
export function applyCoffeeRedemption(
  input: AppProgress,
  event: CoffeeRedeemEvent,
): CoffeeMutationResult {
  const state = cloneProgress(input)

  if (hasProcessed(state, event.eventId)) {
    return {
      state,
      changed: false,
      message: 'Это погашение уже обработано — повтор не сбрасывает цикл.',
    }
  }

  const coupon = state.coffee.coupons.find((item) => item.id === event.couponId)
  if (!coupon) {
    markProcessed(state, event.eventId)
    return {
      state,
      changed: true,
      message: 'Купон не найден.',
    }
  }

  if (coupon.status === 'redeemed') {
    markProcessed(state, event.eventId)
    return {
      state,
      changed: true,
      message: 'Купон уже использован. Новый цикл не сбрасывается повторно.',
    }
  }

  if (state.coffee.cycle.activeCouponId !== coupon.id) {
    markProcessed(state, event.eventId)
    return {
      state,
      changed: true,
      message: 'Этот купон сейчас нельзя погасить.',
    }
  }

  // ID фиксируем и при отказе/отмене, чтобы тот же ID не прошёл повторно как approve.
  markProcessed(state, event.eventId)

  if (event.outcome === 'declined') {
    return {
      state,
      changed: true,
      message: 'Погашение отклонено. Купон остаётся активным.',
    }
  }

  if (event.outcome === 'canceled') {
    return {
      state,
      changed: true,
      message: 'Погашение отменено. Купон остаётся активным.',
    }
  }

  coupon.status = 'redeemed'
  coupon.redeemedAt = event.at
  coupon.redeemEventId = event.eventId

  // Новый цикл с нуля; история купонов и значки сохраняются в том же обновлении.
  state.coffee.cycle = createEmptyCycle()
  clearDemoFlags(state)

  return {
    state,
    changed: true,
    message: 'Купон погашен. Новый цикл: 0 из 6.',
  }
}

/**
 * Отдельный помеченный пресет «4 из 6».
 * Сохраняет основной цикл в снимок и не трогает купоны / музейный прогресс.
 * Включает пример значка «Первый глоток», если его ещё нет.
 */
export function applyDemoPreset4of6(input: AppProgress): CoffeeMutationResult {
  const state = cloneProgress(input)
  const required = COFFEE_PROGRAM.stampsRequired
  const at = new Date().toISOString()

  if (getActiveCoupon(state)?.status === 'ready') {
    return {
      state: input,
      changed: false,
      message: 'Сначала погасите активный купон, затем примените пресет.',
    }
  }

  if (!state.coffee.demoPresetApplied) {
    state.coffee.mainCycleSnapshot = structuredClone(state.coffee.cycle)
  }

  const cycle = createEmptyCycle()
  const stampEventIds: string[] = []

  for (let i = 1; i <= DEMO_PRESET_STAMPS; i += 1) {
    const eventId = `${DEMO_PRESET_EVENT_PREFIX}-${cycle.id}-${i}`
    stampEventIds.push(eventId)
    markProcessed(state, eventId)
  }

  cycle.stamps = DEMO_PRESET_STAMPS
  cycle.stampEventIds = stampEventIds
  state.coffee.cycle = cycle
  state.coffee.demoPresetApplied = true

  const unlockedFirstSip = unlockFirstSipIfNeeded(
    state,
    DEMO_PRESET_FIRST_SIP_EVENT_ID,
    at,
  )
  markProcessed(state, DEMO_PRESET_FIRST_SIP_EVENT_ID)

  const badgeNote = unlockedFirstSip
    ? ' Пример значка «Первый глоток» открыт.'
    : ' Значок «Первый глоток» уже в коллекции.'

  return {
    state,
    changed: true,
    message: `Пресет · ${DEMO_PRESET_STAMPS} из ${required}.${badgeNote}`,
  }
}

/**
 * Возвращает основной цикл из снимка, не затрагивая купоны и значки.
 */
export function clearDemoPreset4of6(input: AppProgress): CoffeeMutationResult {
  const state = cloneProgress(input)

  if (!state.coffee.demoPresetApplied) {
    return {
      state: input,
      changed: false,
      message: 'Пресет не активен.',
    }
  }

  const snapshot = state.coffee.mainCycleSnapshot
  state.coffee.cycle = snapshot
    ? structuredClone(snapshot)
    : createEmptyCycle()
  state.coffee.mainCycleSnapshot = null
  state.coffee.demoPresetApplied = false

  const required = COFFEE_PROGRAM.stampsRequired
  return {
    state,
    changed: true,
    message: `Основной прогресс возвращён: ${state.coffee.cycle.stamps} из ${required}.`,
  }
}

export function getReadyCoffeeCoupon(
  state: AppProgress,
): CoffeeCoupon | null {
  const active = getActiveCoupon(state)
  return active?.status === 'ready' ? active : null
}
