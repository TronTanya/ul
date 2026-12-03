import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { StampTrack } from '../components/StampTrack'
import {
  BADGE_FIRST_SIP_ID,
  COFFEE_PROGRAM,
  getBadgeById,
  getPlaceById,
} from '@shared/data/catalog'
import { Icon } from '../icons'
import { goBackInApp } from '../navigation/goBack'
import { useAppNav } from '../state/appNav'
import { useAppState } from '../state/appStateContext'
import { SIMULATOR_PLACES } from '@shared/state/coffeeLogic'
import {
  getFavoritePlaceIds,
  isPlaceFavorite,
  subscribeFavorites,
  togglePlaceFavorite,
} from '../state/favoritePlaces'
import type { PaymentOutcome } from '@shared/state/progressTypes'
import { Icon3D } from '../ui'
import './CoffeeScreen.css'

function useFavorites() {
  return useSyncExternalStore(
    subscribeFavorites,
    getFavoritePlaceIds,
    getFavoritePlaceIds,
  )
}

/** Разные подписи статусов для оплаты / отметки / купона / погашения. */
function statusCaption(message: string | null): string | null {
  if (!message) return null
  if (message.startsWith('Купон погашен')) return 'Погашение'
  if (message.startsWith('Купон готов')) return 'Купон выдан'
  if (message.startsWith('Отметка начислена')) return 'Отметка'
  if (
    message.startsWith('Оплата') ||
    message.includes('отклонен') ||
    message.includes('отменен') ||
    message.includes('не подходит') ||
    message.includes('Другой партнёр')
  ) {
    return 'Оплата'
  }
  if (message.includes('Стартовый прогресс') || message.includes('предыдущих дней')) {
    return 'Прогресс'
  }
  return 'Статус'
}

export function CoffeeScreen() {
  const { closeOverlay, setActiveTab } = useAppNav()
  const {
    coffeeStamps,
    coffeeRequired,
    coffeeLabel,
    readyCoupon,
    couponHistory,
    lastMessage,
    simulatePurchase,
    redeemReadyCoupon,
    applyDemoPreset,
    clearDemoPreset,
    resetProgress,
    hasFirstSipBadge,
    demoPresetApplied,
    demoStreakApplied,
    applyDemoStreakPreset,
  } = useAppState()

  useFavorites()

  const place = getPlaceById(COFFEE_PROGRAM.placeId)
  const placeId = place?.id ?? COFFEE_PROGRAM.placeId
  const favorite = isPlaceFavorite(placeId)
  const firstSip = getBadgeById(BADGE_FIRST_SIP_ID)
  const hasFirstSip = hasFirstSipBadge

  const [termsOpen, setTermsOpen] = useState(false)
  const [simPlaceId, setSimPlaceId] = useState(COFFEE_PROGRAM.placeId)
  const [eligibleItem, setEligibleItem] = useState(true)
  const [fixedEventId, setFixedEventId] = useState('')
  const [fixedRedeemEventId, setFixedRedeemEventId] = useState('')
  // Код показан для конкретного купона: новый купон снова скрыт.
  const [cashierCodeFor, setCashierCodeFor] = useState<string | null>(null)
  const showCashierCode = readyCoupon !== null && cashierCodeFor === readyCoupon.id

  const redeemedHistory = useMemo(
    () => couponHistory.filter((coupon) => coupon.status === 'redeemed'),
    [couponHistory],
  )
  const statusLabel = statusCaption(lastMessage)

  useEffect(() => {
    const token = 'ulybka-coffee'
    if (window.history.state?.ulybkaCoffee !== token) {
      window.history.pushState({ ulybkaCoffee: token }, '')
    }
    const onPop = () => closeOverlay()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [closeOverlay])

  const runPayment = (outcome: PaymentOutcome) => {
    simulatePurchase({
      placeId: simPlaceId,
      outcome,
      eligibleItem,
      eventId: fixedEventId.trim() || undefined,
    })
  }

  const runRedemption = (outcome: PaymentOutcome) => {
    redeemReadyCoupon({
      outcome,
      eventId: fixedRedeemEventId.trim() || undefined,
    })
    if (outcome === 'approved') setCashierCodeFor(null)
  }

  const openFirstSip = () => {
    if (hasFirstSip) {
      closeOverlay()
      setActiveTab('collection')
      return
    }
    setTermsOpen(true)
  }

  const scrollToPaySim = () => {
    const el = document.getElementById('coffee-pay-sim')
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <section className="coffee-screen" aria-labelledby="coffee-place-title">
      <header className="coffee-screen__nav">
        <button
          type="button"
          className="coffee-screen__icon-btn"
          onClick={() => goBackInApp('ulybkaCoffee', closeOverlay)}
          aria-label="Назад"
        >
          <Icon name="arrow-left" size={20} />
        </button>
        <button
          type="button"
          className={`coffee-screen__icon-btn coffee-screen__favorite${favorite ? ' is-on' : ''}`}
          onClick={() => togglePlaceFavorite(placeId)}
          aria-pressed={favorite}
          aria-label={
            favorite ? 'Убрать из избранного' : 'Добавить в избранное'
          }
        >
          <Icon
            name="favorite"
            tone={favorite ? 'active' : 'inactive'}
            className={favorite ? 'coffee-screen__favorite-icon is-on' : undefined}
          />
        </button>
      </header>

      <div className="coffee-screen__hero">
        <div className="coffee-screen__hero-text">
          <Icon3D name="coffee" size={48} className="coffee-screen__cup-mark" />
          <div>
            <div className="coffee-screen__hero-top">
              <h1 id="coffee-place-title" className="coffee-screen__place">
                {place?.title ?? 'Бодрый день'}
              </h1>
            </div>
            <p className="coffee-screen__district">
              <Icon name="map" size={16} tone="inactive" />
              {place?.district ?? 'Квартал труда'}
            </p>
          </div>
        </div>
        <img
          className="coffee-screen__photo"
          src={place?.photoSrc ?? '/places/bakery.svg'}
          alt={place?.photoAlt ?? 'Кофе'}
          width={640}
          height={360}
        />
      </div>

      <article className="coffee-screen__panel">
        <div className="coffee-screen__panel-head">
          <h2 className="coffee-screen__rule">{COFFEE_PROGRAM.ruleLabel}</h2>
          <p className="coffee-screen__count" aria-live="polite">
            {coffeeStamps} из {coffeeRequired}
          </p>
        </div>
        <StampTrack
          filled={coffeeStamps}
          required={coffeeRequired}
          label={`Прогресс отметок: ${coffeeStamps} из ${coffeeRequired}`}
        />
        <p className="coffee-screen__preset">{coffeeLabel}</p>
        {demoPresetApplied ? (
          <p
            className="coffee-screen__demo-banner"
            role="status"
            aria-live="polite"
          >
            <Icon name="info" size={16} className="coffee-screen__demo-icon" />
            <span>
              Стартовый прогресс. Ваш основной счётчик сохранён и вернётся,
              когда вы выключите стартовый прогресс.
            </span>
          </p>
        ) : null}

        {readyCoupon ? (
          <div className="coffee-screen__coupon" role="status">
            <p className="coffee-screen__coupon-title">Купон готов</p>
            <p className="coffee-screen__coupon-text">{readyCoupon.title}</p>
            <p className="coffee-screen__coupon-hint">
              Просмотр кода не погашает купон. Погашение — отдельным
              подтверждением.
            </p>
            {showCashierCode ? (
              <p className="coffee-screen__coupon-code">
                Код для кассы: <strong>{readyCoupon.code}</strong>
              </p>
            ) : null}
            <div className="coffee-screen__actions">
              <button
                type="button"
                className="coffee-screen__btn"
                onClick={() => setCashierCodeFor(readyCoupon.id)}
                aria-pressed={showCashierCode}
              >
                {showCashierCode ? 'Код показан' : 'Показать на кассе'}
              </button>
            </div>
            <label className="coffee-screen__field">
              <span>ID погашения (пусто = новый)</span>
              <input
                type="text"
                value={fixedRedeemEventId}
                onChange={(event) => setFixedRedeemEventId(event.target.value)}
                placeholder="redeem-1"
                autoComplete="off"
              />
            </label>
            <div className="coffee-screen__actions">
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--secondary"
                onClick={() => runRedemption('approved')}
              >
                Подтвердить погашение
              </button>
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--danger"
                onClick={() => runRedemption('declined')}
              >
                Отказать
              </button>
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--ghost"
                onClick={() => runRedemption('canceled')}
              >
                Отменить
              </button>
            </div>
          </div>
        ) : null}
      </article>

      <button
        type="button"
        className="coffee-screen__pay-link"
        onClick={() => setTermsOpen((open) => !open)}
        aria-expanded={termsOpen}
      >
        <span className="coffee-screen__pay-icon" aria-hidden="true">
          <Icon name="biometric" tone="active" />
        </span>
        <span className="coffee-screen__pay-label">
          Оплачивайте кофе улыбкой
        </span>
        <Icon
          name="chevron-down"
          size={18}
          tone="inactive"
          className={`coffee-screen__pay-chevron${termsOpen ? ' is-open' : ''}`}
        />
      </button>

      {termsOpen ? (
        <article className="coffee-screen__panel coffee-screen__terms">
          <div className="coffee-screen__sim-head">
            <h2 className="coffee-screen__rule">Условия программы</h2>
          </div>
          <p className="coffee-screen__hint">
            {place?.offerTerms ??
              'Седьмой кофе в подарок после шести подтверждённых покупок.'}{' '}
            Одна отметка — за одну уникальную подходящую оплату улыбкой у этого
            партнёра.
          </p>
          <button
            type="button"
            className="coffee-screen__btn"
            onClick={scrollToPaySim}
          >
            Попробовать оплату
          </button>
        </article>
      ) : null}

      <button
        type="button"
        className="coffee-screen__badge-card"
        onClick={openFirstSip}
        aria-label={`Значок «Первый глоток»: ${hasFirstSip ? 'получен' : 'ещё не получен'}`}
      >
        <img
          className="coffee-screen__badge-art"
          src={firstSip?.imageSrc ?? '/badges/first-sip.svg'}
          alt=""
          width={64}
          height={64}
        />
        <span className="coffee-screen__badge-body">
          <span
            className={`coffee-screen__badge-status${hasFirstSip ? ' is-earned' : ''}`}
          >
            {hasFirstSip ? (
              <>
                <Icon name="success" size={16} tone="active" /> Получен
              </>
            ) : (
              'Ещё не получен'
            )}
          </span>
          <span className="coffee-screen__badge-title">Первый глоток</span>
          {!hasFirstSip ? (
            <span className="coffee-screen__badge-hint">
              {firstSip?.condition}
            </span>
          ) : null}
        </span>
      </button>

      <article
        className="coffee-screen__panel coffee-screen__simulator"
        id="coffee-pay-sim"
      >
        <div className="coffee-screen__sim-head">
          <h2 className="coffee-screen__rule">Симулятор покупки</h2>
        </div>
        <p className="coffee-screen__hint">
          Имитирует платёж без камеры, биометрии и списания. Отказ, отмена,
          другой партнёр, неподходящий товар и повтор того же ID отметку не
          дают.
        </p>

        <label className="coffee-screen__field">
          <span>Партнёр</span>
          <select
            value={simPlaceId}
            onChange={(event) => setSimPlaceId(event.target.value)}
          >
            {SIMULATOR_PLACES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="coffee-screen__check">
          <input
            type="checkbox"
            checked={eligibleItem}
            onChange={(event) => setEligibleItem(event.target.checked)}
          />
          <span>Подходящий кофе для отметок</span>
        </label>

        <label className="coffee-screen__field">
          <span>ID события (пусто = новый)</span>
          <input
            type="text"
            value={fixedEventId}
            onChange={(event) => setFixedEventId(event.target.value)}
            placeholder="pay-1"
            autoComplete="off"
          />
        </label>

        <div className="coffee-screen__actions">
          <button
            type="button"
            className="coffee-screen__btn"
            onClick={() => runPayment('approved')}
          >
            Подтвердить оплату
          </button>
          <button
            type="button"
            className="coffee-screen__btn coffee-screen__btn--danger"
            onClick={() => runPayment('declined')}
          >
            Отказать
          </button>
          <button
            type="button"
            className="coffee-screen__btn coffee-screen__btn--ghost"
            onClick={() => runPayment('canceled')}
          >
            Отменить
          </button>
        </div>

        <div
          className="coffee-screen__demo-scenario"
          aria-label="Стартовый прогресс"
        >
          <p className="coffee-screen__demo-label">
            {demoPresetApplied ? 'Стартовый прогресс включён' : 'Стартовый прогресс · 4 из 6'}
          </p>
          <p className="coffee-screen__demo-hint">
            Готовый прогресс для показа. Основной цикл
            сохраняется при входе и возвращается при выходе.
          </p>
          <div className="coffee-screen__actions">
            {demoPresetApplied ? (
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--secondary"
                onClick={() => clearDemoPreset()}
              >
                Вернуть мой прогресс
              </button>
            ) : (
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--secondary"
                onClick={() => applyDemoPreset()}
              >
                Прогресс · 4 из 6
              </button>
            )}
            {!demoStreakApplied ? (
              <button
                type="button"
                className="coffee-screen__btn coffee-screen__btn--secondary"
                onClick={() => applyDemoStreakPreset()}
              >
                Серия · 6 дней
              </button>
            ) : null}
            <button
              type="button"
              className="coffee-screen__btn coffee-screen__btn--ghost"
              onClick={() => {
                resetProgress()
                setCashierCodeFor(null)
              }}
            >
              Сбросить прогресс
            </button>
          </div>
        </div>
      </article>

      {lastMessage ? (
        <p className="coffee-screen__status" role="status" aria-live="polite">
          <strong>{statusLabel}.</strong> {lastMessage}
        </p>
      ) : null}

      {redeemedHistory.length > 0 ? (
        <article className="coffee-screen__panel">
          <h2 className="coffee-screen__rule">История купонов</h2>
          <ul className="coffee-screen__history">
            {redeemedHistory.map((coupon) => (
              <li key={coupon.id}>
                <span>{coupon.title}</span>
                <span className="coffee-screen__history-meta">
                  {coupon.code} · использован
                </span>
              </li>
            ))}
          </ul>
        </article>
      ) : null}
    </section>
  )
}
