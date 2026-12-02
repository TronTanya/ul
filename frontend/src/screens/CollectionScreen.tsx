import { useEffect, useId, useRef, useState } from 'react'
import {
  BADGE_DISTRICT_EXPERT_ID,
  BADGE_FIRST_SIP_ID,
  BADGE_MUSEUM_TOGETHER_ID,
  BADGE_WEEK_STREAK_ID,
  BADGES,
  COFFEE_PROGRAM,
  FAMILY_QUEST,
  getPlaceById,
  PLACE_CAFE_ID,
  PLACE_MUSEUM_ID,
  PLACE_SHOP_ID,
  SHARED_QUEST_BADGE_IDS,
  BADGE_CHALLENGER_ID,
  BADGE_FAMILY_WEEK_ID,
} from '@shared/data/catalog'
import { useKidsLink } from '../kidsLink/KidsLinkProvider'
import { WeeklyChallenges } from '../challenges/WeeklyChallenges'
import { useWeeklyChallenges } from '../challenges/useWeeklyChallenges'
import type { ChallengeView } from '@shared/state/challengeLogic'
import type { Badge } from '@shared/data/types'
import { Icon } from '../icons'
import { Icon3D, type Icon3DName } from '../ui'
import { useAppNav } from '../state/AppNavContext'
import { useAppState } from '../state/AppStateProvider'
import { Button, StatusLabel } from '../ui'
import { SmileLevelCard } from '../components/SmileLevelCard'
import { STREAK_BADGE_DAYS } from '@shared/state/activityLogic'
import './CollectionScreen.css'

type BadgeView = Badge & {
  earned: boolean
  earnedAt: string | null
  progressLabel: string | null
  ctaLabel: string
}

type OfferCard = {
  id: string
  title: string
  partner: string
  icon: Icon3DName
  onOpen: () => void
}

export function CollectionScreen() {
  const { goToFamily, goToMap, openCoffee } = useAppNav()
  const {
    coffeeStamps,
    coffeeRequired,
    earnedBadges,
    districtLabel,
    districtVisited,
    districtRequired,
    levelInfo,
    streakInfo,
  } = useAppState()

  const kidsLink = useKidsLink()
  const challenges = useWeeklyChallenges()
  // Значки за совместные задания и челленджи считаются из событий.
  const allEarned = [...earnedBadges]
  for (const extra of [...kidsLink.earnedBadges, ...challenges.rewards.badges]) {
    if (!allEarned.some((b) => b.badgeId === extra.badgeId)) allEarned.push(extra)
  }

  const scrollToKidsQuests = () => {
    window.setTimeout(() => {
      document.getElementById('kids-quests')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 350)
  }

  const openChallenge = (challenge: ChallengeView) => {
    if (challenge.id === 'family-2') {
      goToFamily()
      scrollToKidsQuests()
      return
    }
    // Оплаты улыбкой — у партнёров на карте.
    goToMap()
  }

  const listRef = useRef<HTMLUListElement | null>(null)
  const savedScroll = useRef(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const detailTitleId = useId()

  const bakery = getPlaceById(COFFEE_PROGRAM.placeId)
  const cafe = getPlaceById(PLACE_CAFE_ID)
  const shop = getPlaceById(PLACE_SHOP_ID)
  const museum = getPlaceById(PLACE_MUSEUM_ID)
  const progressValue = Math.min(coffeeStamps, coffeeRequired)

  const offers: OfferCard[] = [
    {
      id: 'coffee-gift',
      icon: 'coffee',
      title: 'Седьмой кофе в подарок',
      partner: bakery?.title ?? 'Бодрый день',
      onOpen: () => openCoffee({ placeId: COFFEE_PROGRAM.placeId }),
    },
    {
      id: 'lunch-discount',
      icon: 'food',
      title: '−10% на обед',
      partner: cafe?.title ?? 'Кафе «Северная улыбка»',
      onOpen: () => goToMap(PLACE_CAFE_ID),
    },
    {
      id: 'shop-discount',
      icon: 'shopping',
      title: '−10% при оплате улыбкой',
      partner: shop?.title ?? 'Северная полка',
      onOpen: () => goToMap(PLACE_SHOP_ID),
    },
    {
      id: 'family-museum',
      icon: 'museum',
      title: 'Значок «Вместе в музей»',
      partner: museum?.title ?? 'Музей истории Якутии',
      onOpen: () => goToMap(PLACE_MUSEUM_ID),
    },
    {
      id: 'double-stamp',
      icon: 'coffee',
      title: 'Двойная отметка за кофе',
      partner: bakery?.title ?? 'Бодрый день',
      onOpen: () => openCoffee({ placeId: COFFEE_PROGRAM.placeId }),
    },
    {
      id: 'family-dessert',
      icon: 'food',
      title: 'Десерт в подарок ребёнку',
      partner: cafe?.title ?? 'Кафе «Северная улыбка»',
      onOpen: () => goToMap(PLACE_CAFE_ID),
    },
  ]

  const views: BadgeView[] = BADGES.map((badge) => {
    const earned = allEarned.find((item) => item.badgeId === badge.id)
    const isEarned = Boolean(earned)
    let progressLabel: string | null = null
    let ctaLabel = 'Подробнее'

    if (badge.id === BADGE_FIRST_SIP_ID) {
      ctaLabel = 'К программе'
    } else if (badge.id === BADGE_DISTRICT_EXPERT_ID) {
      progressLabel =
        districtLabel || `Посещено ${districtVisited} из ${districtRequired}`
      ctaLabel = 'Открыть карту'
    } else if (badge.id === BADGE_MUSEUM_TOGETHER_ID) {
      ctaLabel = 'К заданию'
    } else if (SHARED_QUEST_BADGE_IDS.includes(badge.id)) {
      ctaLabel = 'К совместным заданиям'
    } else if (badge.id === BADGE_FAMILY_WEEK_ID || badge.id === BADGE_CHALLENGER_ID) {
      ctaLabel = 'К челленджам'
    } else if (badge.id === BADGE_WEEK_STREAK_ID) {
      progressLabel = `Серия: ${Math.min(streakInfo.current, STREAK_BADGE_DAYS)} из ${STREAK_BADGE_DAYS} дней`
      ctaLabel = 'К программе'
    }

    return {
      ...badge,
      earned: isEarned,
      earnedAt: earned?.earnedAt ?? null,
      progressLabel,
      ctaLabel,
    }
  })

  const selected = views.find((badge) => badge.id === selectedId) ?? null

  useEffect(() => {
    if (!selectedId) return
    const token = 'ulybka-badge-detail'
    if (window.history.state?.ulybkaBadgeDetail !== token) {
      window.history.pushState({ ulybkaBadgeDetail: token }, '')
    }
    const onPop = () => {
      setSelectedId(null)
      requestAnimationFrame(() => {
        if (listRef.current) {
          listRef.current.scrollTop = savedScroll.current
        }
      })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [selectedId])

  const openDetail = (badgeId: string) => {
    savedScroll.current = listRef.current?.scrollTop ?? window.scrollY
    setSelectedId(badgeId)
  }

  const closeDetail = () => {
    if (window.history.state?.ulybkaBadgeDetail) {
      window.history.back()
      return
    }
    setSelectedId(null)
  }

  const runCta = (badge: BadgeView) => {
    if (badge.id === BADGE_FIRST_SIP_ID || badge.id === BADGE_WEEK_STREAK_ID) {
      openCoffee({ placeId: COFFEE_PROGRAM.placeId })
      return
    }
    if (badge.id === BADGE_DISTRICT_EXPERT_ID) {
      goToMap()
      return
    }
    if (badge.id === BADGE_MUSEUM_TOGETHER_ID) {
      goToFamily({ focusQuest: true })
      return
    }
    if (SHARED_QUEST_BADGE_IDS.includes(badge.id)) {
      goToFamily()
      scrollToKidsQuests()
      return
    }
    if (badge.id === BADGE_FAMILY_WEEK_ID || badge.id === BADGE_CHALLENGER_ID) {
      closeDetail()
      window.setTimeout(() => {
        document.getElementById('weekly-challenges-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 200)
    }
  }

  if (selected) {
    const statusText = selected.earned ? 'Получен' : 'Ещё не получен'
    return (
      <section
        className="collection-screen collection-screen--detail"
        aria-labelledby={detailTitleId}
      >
        <header className="collection-detail__nav">
          <button
            type="button"
            className="collection-detail__back"
            onClick={closeDetail}
            aria-label="Назад к наградам"
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 id={detailTitleId} className="collection-detail__heading">
            {selected.title}
          </h1>
        </header>

        <article
          className={`collection-detail__card${selected.earned ? ' is-earned' : ''}`}
        >
          <img
            className="collection-detail__art"
            src={selected.imageSrc ?? '/badges/first-sip.svg'}
            alt=""
            width={120}
            height={120}
          />
          <StatusLabel
            tone={selected.earned ? 'success' : 'locked'}
            icon={selected.earned ? 'success' : 'locked'}
          >
            {statusText}
          </StatusLabel>
          <h2 className="collection-detail__title">{selected.title}</h2>
          <p className="collection-detail__condition">{selected.condition}</p>
          {selected.progressLabel ? (
            <p className="collection-detail__progress">{selected.progressLabel}</p>
          ) : null}
          {selected.earned && selected.earnedAt ? (
            <p className="collection-detail__date">
              Получен · {new Date(selected.earnedAt).toLocaleString('ru-RU')}
            </p>
          ) : null}
          <Button
            variant={selected.earned ? 'secondary' : 'primary'}
            fullWidth
            onClick={() => runCta(selected)}
          >
            {selected.ctaLabel}
          </Button>
          {selected.id === BADGE_MUSEUM_TOGETHER_ID ? (
            <p className="collection-detail__hint">
              Квест «{FAMILY_QUEST.title}» открывается во вкладке «Семья».
            </p>
          ) : null}
        </article>
      </section>
    )
  }

  return (
    <section className="collection-screen" aria-labelledby="collection-title">
      <header className="collection-screen__intro">
        <h1 id="collection-title" className="collection-screen__title">
          Награды
        </h1>
        <p className="collection-screen__lead">
          Прогресс и предложения партнёров без лишнего шума
        </p>
      </header>

      <SmileLevelCard
        levelInfo={levelInfo}
        streakInfo={streakInfo}
        variant="full"
        weekBadgeEarned={earnedBadges.some((badge) => badge.badgeId === BADGE_WEEK_STREAK_ID)}
      />

      <WeeklyChallenges onOpen={openChallenge} />

      <article
        className="loyalty-progress"
        aria-labelledby="loyalty-progress-title"
      >
        <div className="loyalty-progress__head">
          <h2 id="loyalty-progress-title" className="loyalty-progress__title">
            Ваш прогресс
          </h2>
          <p className="loyalty-progress__value">
            {progressValue} из {coffeeRequired} покупок
          </p>
        </div>

        <ol
          className="loyalty-progress__steps"
          aria-label={`Шаги программы: ${progressValue} из ${coffeeRequired}`}
        >
          {Array.from({ length: coffeeRequired }, (_, index) => {
            const step = index + 1
            const filled = index < progressValue
            return (
              <li
                key={step}
                className={`loyalty-progress__step${filled ? ' is-filled' : ''}`}
              >
                <span className="loyalty-progress__dot" aria-hidden="true">
                  {step}
                </span>
                <span className="visually-hidden">
                  Шаг {step}
                  {filled ? ', выполнен' : ', ещё нет'}
                </span>
              </li>
            )
          })}
        </ol>
      </article>

      <section
        className="collection-screen__block"
        aria-labelledby="available-rewards-title"
      >
        <h2 id="available-rewards-title" className="collection-screen__section">
          Доступные награды
        </h2>
        <ul className="collection-screen__offers motion-stagger">
          {offers.map((offer) => (
            <li key={offer.id}>
              <button
                type="button"
                className="loyalty-offer"
                onClick={offer.onOpen}
              >
                <Icon3D name={offer.icon} className="loyalty-offer__icon" />
                <span className="loyalty-offer__copy">
                  <span className="loyalty-offer__title">{offer.title}</span>
                  <span className="loyalty-offer__partner">{offer.partner}</span>
                </span>
                <Icon
                  name="chevron-right"
                  size={18}
                  tone="inactive"
                  className="loyalty-offer__chevron"
                />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="collection-screen__block"
        aria-labelledby="badges-title"
      >
        <h2 id="badges-title" className="collection-screen__section">
          Мои значки
        </h2>
        <ul
          className="collection-screen__badges"
          ref={listRef}
          aria-label="Мои значки"
        >
          {views.map((badge) => (
            <li key={badge.id}>
              <button
                type="button"
                className={`loyalty-badge${badge.earned ? ' is-earned' : ''}`}
                onClick={() => openDetail(badge.id)}
                aria-label={`${badge.title}: ${badge.earned ? 'получен' : 'ещё не получен'}`}
              >
                <img
                  className="loyalty-badge__art"
                  src={badge.imageSrc ?? '/badges/first-sip.svg'}
                  alt=""
                  width={58}
                  height={58}
                />
                <span className="loyalty-badge__body">
                  <span className="loyalty-badge__title">{badge.title}</span>
                  <span className="loyalty-badge__tag">
                    <Icon
                      name={badge.earned ? 'success' : 'locked'}
                      size={12}
                      className="loyalty-badge__tag-icon"
                    />
                    {badge.earned ? 'Получен' : 'Ещё не получен'}
                  </span>
                  {!badge.earned && badge.progressLabel ? (
                    <span className="loyalty-badge__progress">
                      {badge.progressLabel}
                    </span>
                  ) : null}
                </span>
                <Icon
                  name="chevron-right"
                  size={18}
                  tone="inactive"
                  className="loyalty-badge__chevron"
                />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}
