import { useEffect } from 'react'
import { FAMILY_QUEST, getPlaceById } from '@shared/data/catalog'
import { Icon } from '../icons'
import {
  FAMILY_CHILDREN,
  formatChildAge,
} from '@shared/data/family'
import { goBackInApp } from '../navigation/goBack'
import { Button, ProfileMenuItem, StatusLabel } from '../ui'
import { Icon3D } from '../ui/Icon3D'
import { useAppNav } from '../state/AppNavContext'
import { useFamilyLocation } from '../state/FamilyLocationProvider'
import { useFamilyPurchases } from '../state/FamilyPurchaseProvider'
import { useAppState } from '../state/AppStateProvider'
import { GeoSettingsDetail } from './family/GeoSettingsDetail'
import { MuseumQuestDetail } from './family/MuseumQuestDetail'
import { NotificationsDetail } from './family/NotificationsDetail'
import { ParticipantDetail } from './family/ParticipantDetail'
import { PhoneLocationDetail } from './family/PhoneLocationDetail'
import { PurchaseDetail } from './family/PurchaseDetail'
import { KidsChildRow, KidsQuestCards } from '../kidsLink/KidsLinkSection'
import './FamilyScreen.css'
import './family/FamilyDetailShell.css'
import './family/PhoneMiniMap.css'

export function FamilyScreen() {
  const {
    familyPanel,
    openFamilyMember,
    openFamilyPanel,
    closeFamilyPanel,
    closeOverlay,
  } = useAppNav()
  const { quest, questStatusLabel, hasMuseumBadge, lastMessage } = useAppState()
  const { setSelectedParticipantId: setLocationMember } = useFamilyLocation()
  const { setSelectedParticipantId: setPurchaseMember } = useFamilyPurchases()

  const museum = getPlaceById(FAMILY_QUEST.placeId)

  useEffect(() => {
    if (!familyPanel) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeFamilyPanel()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [familyPanel, closeFamilyPanel])

  useEffect(() => {
    if (!familyPanel) return
    const token = `family:${familyPanel}`
    if (window.history.state?.ulybkaFamily !== token) {
      window.history.pushState({ ulybkaFamily: token }, '')
    }
    const onPop = () => closeFamilyPanel()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [familyPanel, closeFamilyPanel])

  const backFromPanel = () => goBackInApp('ulybkaFamily', closeFamilyPanel)

  if (familyPanel === 'participant') {
    return <ParticipantDetail onBack={backFromPanel} />
  }
  if (familyPanel === 'location') {
    return <PhoneLocationDetail onBack={backFromPanel} />
  }
  if (familyPanel === 'purchase') {
    return <PurchaseDetail onBack={backFromPanel} />
  }
  if (familyPanel === 'settings') {
    return <GeoSettingsDetail onBack={backFromPanel} />
  }
  if (familyPanel === 'notifications') {
    return <NotificationsDetail onBack={backFromPanel} />
  }
  if (familyPanel === 'quest') {
    return <MuseumQuestDetail onBack={backFromPanel} />
  }

  return (
    <section className="family-screen" aria-labelledby="family-title">
      <header className="family-screen__intro">
        <div className="family-screen__top">
          <h1 id="family-title" className="family-screen__heading">
            Семья
          </h1>
          <button
            type="button"
            className="family-screen__close"
            aria-label="Закрыть семью"
            onClick={closeOverlay}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="family-screen__lead">
          Дети семьи — геопозиция телефона и покупки в профиле
        </p>
      </header>

      <div className="family-screen__members motion-stagger" role="list">
        <KidsChildRow />
        {FAMILY_CHILDREN.map((child) => {
          const age = formatChildAge(child.ageYears)
          return (
            <button
              key={child.id}
              type="button"
              className="family-member-row"
              role="listitem"
              onClick={() => {
                setLocationMember(child.id)
                setPurchaseMember(child.id)
                openFamilyMember(child.id)
              }}
              aria-label={`${child.name}, ребёнок. Открыть профиль`}
            >
              <img
                className="family-member-row__avatar"
                src={child.avatarSrc}
                alt=""
                width={56}
                height={56}
              />
              <span className="family-member-row__text">
                <span className="family-member-row__name">{child.name}</span>
                <span className="family-member-row__role">
                  {age ? `${child.role} · ${age}` : child.role}
                </span>
              </span>
              <Icon
                name="chevron-right"
                size={18}
                tone="inactive"
                className="family-member-row__chevron"
              />
            </button>
          )
        })}
      </div>

      <ProfileMenuItem
        label="Настройки геопозиции"
        icon="settings"
        className="family-screen__settings"
        onClick={() => openFamilyPanel('settings')}
      />

      <article className="quest-card" id="family-quest">
        <div className="quest-card__top">
          <h2 className="quest-card__title">{FAMILY_QUEST.title}</h2>
          <Icon3D name="museum" size={44} />
        </div>
        <p className="quest-card__text">{FAMILY_QUEST.description}</p>
        <p className="quest-card__meta">
          Место: {museum?.title}
          <br />
          {museum?.address}
        </p>
        <p className="quest-card__status">
          <span className="quest-card__status-dot" aria-hidden="true" />
          Статус: {questStatusLabel}
        </p>
        {quest.startedAt ? (
          <p className="quest-card__meta">
            Начат: {new Date(quest.startedAt).toLocaleString('ru-RU')}
          </p>
        ) : null}
        {hasMuseumBadge ? (
          <StatusLabel tone="success" icon="success">
            Значок получен
          </StatusLabel>
        ) : null}

        <div className="quest-card__actions">
          <Button fullWidth onClick={() => openFamilyPanel('quest')}>
            Открыть задание
          </Button>
        </div>
      </article>

      <KidsQuestCards />

      {lastMessage ? (
        <p className="family-screen__status" role="status" aria-live="polite">
          {lastMessage}
        </p>
      ) : null}
    </section>
  )
}
