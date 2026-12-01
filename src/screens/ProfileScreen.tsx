import { useId, useState } from 'react'
import { COFFEE_PROGRAM } from '../data/catalog'
import { Icon } from '../icons'
import { useAppNav } from '../state/AppNavContext'
import { useAppState } from '../state/AppStateProvider'
import { useAuth } from '../state/AuthProvider'
import { BottomSheet, ProfileMenuItem } from '../ui'
import { SberIdLoginScreen } from './SberIdLoginScreen'
import './ProfileScreen.css'

const HELP_TOPICS = [
  {
    id: 'smile-pay',
    title: 'Оплата улыбкой — что это и где работает',
    body: 'Оплата улыбкой — подтверждение покупки по биометрии на терминале партнёра. Работает в точках с меткой на карте: кафе, кофейни и магазины Якутска. На терминале улыбнитесь — оплата проходит без карты и телефона.',
  },
  {
    id: 'map',
    title: 'Карта точек и фильтры',
    body: 'В разделе «Карта» показаны партнёры рядом. Фильтры «Все», «Кофе», «Еда» и «Магазины» сужают список. Нажмите метку, чтобы открыть карточку места, маршрут и условия бонуса.',
  },
  {
    id: 'rewards',
    title: 'Награды и прогресс «Бодрый день»',
    body: `В «Наградах» собраны значки и программа «Бодрый день»: ${COFFEE_PROGRAM.ruleLabel.toLowerCase()}. Подходящие покупки кофе дают отметки — прогресс виден на главной и в профиле. Когда отметки набраны, подарок готов к получению.`,
  },
  {
    id: 'family',
    title: 'Семья: дети, геопозиция и покупки',
    body: 'В «Семье» только профили детей. В карточке ребёнка — геопозиция его телефона и список покупок. Доступ к геопозиции и покупкам включается в настройках семьи. Это не «Где я?» с вкладки «Карта».',
  },
  {
    id: 'sber-id',
    title: 'Вход через Сбер ID и выход',
    body: 'На главной войдите через Сбер ID — откроется ваш профиль. Имя и фото подтягиваются из Сбер ID. Выйти можно внизу экрана «Профиль»: после выхода снова появится вход на главной.',
  },
] as const

export function ProfileScreen() {
  const {
    openCoffee,
    openCitySelector,
    goToFamily,
    openFamilyPanel,
    setActiveTab,
  } = useAppNav()
  const { coffeeStamps, coffeeRequired, readyCoupon } = useAppState()
  const { isAuthenticated, profile, loginWithSberId, logout } = useAuth()

  const [helpOpen, setHelpOpen] = useState(false)
  const [openHelpId, setOpenHelpId] = useState<string | null>(HELP_TOPICS[0].id)
  const helpTitleId = useId()

  if (!isAuthenticated || !profile) {
    return (
      <SberIdLoginScreen
        onLogin={async () => {
          await loginWithSberId()
        }}
      />
    )
  }

  const progressValue = Math.min(coffeeStamps, coffeeRequired)
  const progressNote = readyCoupon
    ? 'Подарок готов к получению'
    : `${progressValue} из ${coffeeRequired} до подарка`

  return (
    <section
      className="profile-screen motion-stagger"
      aria-labelledby="profile-title"
    >
      <header className="profile-screen__top">
        <h1 id="profile-title" className="profile-screen__title">
          Профиль
        </h1>
        <button
          type="button"
          className="profile-screen__settings"
          aria-label="Настройки"
          onClick={openCitySelector}
        >
          <Icon name="settings" size={20} tone="inactive" />
        </button>
      </header>

      <div className="profile-screen__identity">
        <span className="profile-screen__identity-glow" aria-hidden="true" />
        <img
          className="profile-screen__avatar"
          src={profile.photoUrl}
          alt={`Фото профиля: ${profile.fullName}`}
          width={72}
          height={72}
          decoding="async"
        />
        <div className="profile-screen__identity-copy">
          <p className="profile-screen__name">{profile.fullName}</p>
          <p className="profile-screen__city">{profile.city}</p>
          <p className="profile-screen__sber">
            <span className="profile-screen__sber-dot" aria-hidden="true" />
            Вход через Сбер ID
          </p>
        </div>
      </div>

      <nav className="profile-screen__menu" aria-label="Разделы профиля">
        <ProfileMenuItem
          label="Мой прогресс"
          meta={progressNote}
          icon="coffee"
          onClick={() => openCoffee({ placeId: COFFEE_PROGRAM.placeId })}
        />
        <ProfileMenuItem
          label="Семья"
          icon="family"
          onClick={() => goToFamily()}
        />
        <ProfileMenuItem
          label="История покупок"
          icon="history"
          onClick={() => openFamilyPanel('purchase')}
        />
        <ProfileMenuItem
          label="Мои значки"
          icon="rewards"
          onClick={() => setActiveTab('collection')}
        />
        <ProfileMenuItem
          label="Помощь"
          icon="help"
          onClick={() => setHelpOpen(true)}
        />
      </nav>

      <button
        type="button"
        className="profile-screen__family-card"
        onClick={() => goToFamily()}
      >
        <span className="profile-screen__family-icon" aria-hidden="true">
          <Icon name="family" size={22} tone="active" />
        </span>
        <span className="profile-screen__family-copy">
          <span className="profile-screen__family-title">
            Добавьте ребёнка в Семью
          </span>
          <span className="profile-screen__family-text">
            Следите за покупками и достижениями вместе
          </span>
        </span>
        <Icon
          name="chevron-right"
          size={18}
          tone="inactive"
          className="profile-screen__family-arrow"
        />
      </button>

      <button
        type="button"
        className="profile-screen__logout"
        onClick={() => {
          logout()
          setActiveTab('home')
        }}
      >
        Выйти из Сбер ID
      </button>

      <BottomSheet
        open={helpOpen}
        title="Помощь"
        titleId={helpTitleId}
        onClose={() => setHelpOpen(false)}
      >
        <div className="profile-help" role="list">
          {HELP_TOPICS.map((topic) => {
            const expanded = openHelpId === topic.id
            return (
              <div
                key={topic.id}
                className="profile-help__item"
                role="listitem"
              >
                <button
                  type="button"
                  className="profile-help__trigger"
                  aria-expanded={expanded}
                  onClick={() =>
                    setOpenHelpId(expanded ? null : topic.id)
                  }
                >
                  <span className="profile-help__title">{topic.title}</span>
                  <Icon
                    name="chevron-right"
                    size={16}
                    tone="inactive"
                    className={
                      expanded
                        ? 'profile-help__chevron profile-help__chevron--open'
                        : 'profile-help__chevron'
                    }
                  />
                </button>
                {expanded ? (
                  <p className="profile-help__body">{topic.body}</p>
                ) : null}
              </div>
            )
          })}
        </div>
      </BottomSheet>
    </section>
  )
}
