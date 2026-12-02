import { useMemo } from 'react'
import {
  COFFEE_PROGRAM,
  getPlaceById,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
  PLACE_SHOP_ID,
} from '@shared/data/catalog'
import { useAppNav } from '../state/AppNavContext'
import { WeeklyChallengesTeaser } from '../challenges/WeeklyChallenges'
import { useAppState } from '../state/AppStateProvider'
import { useAuth } from '../state/AuthProvider'
import { Icon3D, PartnerCard, ProgressIndicator, type Icon3DName } from '../ui'
import { SberIdLoginScreen } from './SberIdLoginScreen'
import { SmileLevelCard } from '../components/SmileLevelCard'
import './HomeScreen.css'

type HomeBonus = {
  id: string
  title: string
  partner: string
  meta: string
  icon: Icon3DName
  onOpen: () => void
}

const TERMINAL_ILLUSTRATION = '/figma/terminal.svg'

function timeGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Доброе утро'
  if (hour >= 12 && hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

function purchasesLeftLabel(remaining: number): string {
  const n = Math.max(0, remaining)
  const mod10 = n % 10
  const mod100 = n % 100
  if (n === 0) return 'Подарок готов'
  if (mod10 === 1 && mod100 !== 11) return `До подарка: ${n} покупка`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `До подарка: ${n} покупки`
  }
  return `До подарка: ${n} покупок`
}

export function HomeScreen() {
  const { openCoffee, openProfile, goToMap, goToFamily, setActiveTab } =
    useAppNav()
  const { coffeeStamps, coffeeRequired, readyCoupon, levelInfo, streakInfo } =
    useAppState()
  const { isAuthenticated, profile, loginWithSberId } = useAuth()

  const place = getPlaceById(COFFEE_PROGRAM.placeId)
  const cafe = getPlaceById(PLACE_CAFE_ID)
  const shop = getPlaceById(PLACE_SHOP_ID)
  const museum = getPlaceById(PLACE_MUSEUM_ID)
  const shortName = profile?.shortName ?? 'Анна'
  const photoUrl = profile?.photoUrl ?? '/images/anna-profile.jpg'

  const greeting = useMemo(
    () => `${timeGreeting(new Date().getHours())}, ${shortName}`,
    [shortName],
  )

  const remaining = readyCoupon
    ? 0
    : Math.max(0, coffeeRequired - coffeeStamps)
  const remainingCopy = readyCoupon
    ? 'Купон готов — откройте «Бодрый день»'
    : purchasesLeftLabel(remaining)

  const moreBonuses: HomeBonus[] = [
    {
      id: 'lunch-discount',
      title: '−10% на обед',
      partner: cafe?.title ?? 'Кафе «Северная улыбка»',
      meta: cafe?.district ?? 'Центр',
      icon: 'food',
      onOpen: () => goToMap(PLACE_CAFE_ID),
    },
    {
      id: 'shop-discount',
      title: '−10% при оплате улыбкой',
      partner: shop?.title ?? 'Северная полка',
      meta: shop?.district ?? 'Центр',
      icon: 'shopping',
      onOpen: () => goToMap(PLACE_SHOP_ID),
    },
    {
      id: 'family-museum',
      title: 'Вместе в музей',
      partner: museum?.title ?? 'Музей истории Якутии',
      meta: 'Семейное задание · взрослый и ребёнок',
      icon: 'museum',
      onOpen: () => goToFamily({ focusQuest: true }),
    },
    {
      id: 'family-dessert',
      title: 'Десерт в подарок ребёнку',
      partner: cafe?.title ?? 'Кафе «Северная улыбка»',
      meta: cafe?.district ?? 'Центр',
      icon: 'food',
      onOpen: () => goToMap(PLACE_CAFE_ID),
    },
  ]

  if (!isAuthenticated) {
    return (
      <SberIdLoginScreen
        onLogin={async () => {
          await loginWithSberId()
          // После входа остаёмся на «Главной», где видны «Бодрый день» и задания.
        }}
      />
    )
  }

  return (
    <section
      className="home-screen motion-stagger"
      aria-labelledby="home-greeting"
    >
      <header className="home-screen__hello">
        <div className="home-screen__hello-copy">
          <p id="home-greeting" className="home-screen__greeting">
            {greeting}
          </p>
          <p className="home-screen__hello-lead">
            Бонусы рядом — без лишнего шума
          </p>
        </div>
        <button
          type="button"
          className="home-screen__avatar-btn"
          onClick={openProfile}
          aria-label={`Открыть профиль: ${shortName}`}
        >
          <img
            className="home-screen__avatar"
            src={photoUrl}
            alt=""
            width={58}
            height={58}
            decoding="async"
          />
        </button>
      </header>

      <article className="home-screen__promo" aria-label="Оплата улыбкой">
        <div className="home-screen__promo-copy">
          <p className="home-screen__promo-eyebrow">Оплата улыбкой</p>
          <h2 className="home-screen__promo-title">
            Улыбнитесь —<br />и покупка уже ваша
          </h2>
          <p className="home-screen__promo-text">
            Терминал узнаёт вас за секунду.<br />
            Без карты и телефона.
          </p>
        </div>
        <img
          className="home-screen__promo-art"
          src={TERMINAL_ILLUSTRATION}
          alt=""
          width={72}
          height={79}
          decoding="async"
          aria-hidden="true"
        />
      </article>

      <SmileLevelCard
        levelInfo={levelInfo}
        streakInfo={streakInfo}
        onClick={() => setActiveTab('collection')}
      />

      <WeeklyChallengesTeaser
        onClick={() => {
          setActiveTab('collection')
          window.setTimeout(() => {
            document
              .getElementById('weekly-challenges-title')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }, 400)
        }}
      />

      <section
        className="home-screen__bonuses"
        aria-labelledby="home-bonuses-title"
      >
        <h2 id="home-bonuses-title" className="home-screen__section-title">
          Ближайшие бонусы
        </h2>

        <div className="home-screen__bonus">
          <PartnerCard
            title={place?.title ?? 'Бодрый день'}
            offer={COFFEE_PROGRAM.ruleLabel}
            meta={`${place?.district ?? 'Якутск'} · подходящий кофе улыбкой`}
            onClick={() => openCoffee({ placeId: COFFEE_PROGRAM.placeId })}
            trailing={<Icon3D name="coffee" />}
          />
          <ProgressIndicator
            className="home-screen__progress"
            value={coffeeStamps}
            max={coffeeRequired}
            label={`Кофе: ${coffeeStamps} из ${coffeeRequired}. ${remainingCopy}`}
          >
            <p
              className={`home-screen__progress-note${readyCoupon ? ' is-ready' : ''}`}
            >
              {readyCoupon
                ? `Купон готов · ${coffeeStamps} из ${coffeeRequired}`
                : `${coffeeStamps} из ${coffeeRequired} · ${remainingCopy}`}
            </p>
          </ProgressIndicator>
        </div>

        <div className="home-screen__more">
          <div className="home-screen__more-head">
            <h3 className="home-screen__more-title">Другие бонусы</h3>
            <button
              type="button"
              className="home-screen__more-link"
              onClick={() => setActiveTab('collection')}
            >
              Все награды
            </button>
          </div>
          <ul className="home-screen__more-list">
            {moreBonuses.map((bonus) => (
              <li key={bonus.id}>
                <PartnerCard
                  title={bonus.partner}
                  offer={bonus.title}
                  meta={bonus.meta}
                  onClick={bonus.onOpen}
                  trailing={<Icon3D name={bonus.icon} />}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </section>
  )
}
