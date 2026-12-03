import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import {
  BADGE_MUSEUM_TOGETHER_ID,
  FAMILY_QUEST,
  getPlaceById,
} from '@shared/data/catalog'
import {
  QUEST_CANDIDATE_MEMBERS,
  QUEST_DEMO_MEMBERS,
  getParticipantById,
} from '@shared/data/family'
import { useAppNav } from '../../state/appNav'
import { useAppState } from '../../state/appStateContext'
import { DEMO_MUSEUM_VISIT_EVENT_ID } from '@shared/state/questLogic'
import {
  formatQuestMemberNames,
  getQuestSelectionStatus,
  getQuestVisitSelection,
  getSelectedQuestMemberIds,
  setQuestMembers,
  subscribeQuestVisitSelection,
  toggleQuestMember,
} from '@shared/state/questVisitSelection'
import { Icon } from '../../icons'
import './MuseumQuestDetail.css'

type MuseumQuestDetailProps = {
  onBack: () => void
}

type VisitUiPhase = 'idle' | 'confirm' | 'pending' | 'error' | 'completed'

function useQuestSelection() {
  return useSyncExternalStore(
    subscribeQuestVisitSelection,
    getQuestVisitSelection,
    getQuestVisitSelection,
  )
}

function formatVisitDate(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function MuseumQuestDetail({ onBack }: MuseumQuestDetailProps) {
  const { goToMap, setActiveTab, closeFamilyPanel } = useAppNav()
  const {
    quest,
    hasMuseumBadge,
    completeMuseumQuestVisit,
    earnedBadges,
  } = useAppState()
  const selected = useQuestSelection()
  const selectionStatus = getQuestSelectionStatus(selected)
  const membersReady = selectionStatus === 'ready'
  const selectedIds = getSelectedQuestMemberIds(selected)
  const museum = getPlaceById(FAMILY_QUEST.placeId)
  const dialogTitleId = useId()
  const confirmRef = useRef<HTMLButtonElement>(null)

  const alreadyDone = quest.status === 'completed' || hasMuseumBadge
  const [localPhase, setPhase] = useState<VisitUiPhase>('idle')
  // Квест уже засчитан (здесь или на сервере) — всегда показываем итог.
  const phase: VisitUiPhase = alreadyDone ? 'completed' : localPhase

  useEffect(() => {
    if (quest.status === 'completed' || hasMuseumBadge) {
      if (quest.participantIds.length > 0) {
        setQuestMembers(quest.participantIds)
      } else {
        setQuestMembers([...QUEST_DEMO_MEMBERS])
      }
    }
  }, [quest.status, quest.participantIds, hasMuseumBadge])

  useEffect(() => {
    if (phase !== 'confirm') return
    confirmRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setPhase('idle')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  const openMuseumOnMap = () => {
    goToMap(FAMILY_QUEST.placeId, { returnToQuest: true })
  }

  const onMarkVisit = () => {
    if (!membersReady || phase === 'pending' || alreadyDone) return
    setPhase('confirm')
  }

  const onCancelConfirm = () => {
    if (phase === 'pending') return
    setPhase('idle')
  }

  const runApproval = async () => {
    if (phase === 'pending') return
    setPhase('pending')
    // Короткая пауза симулятора: повторные нажатия недоступны.
    await new Promise((resolve) => window.setTimeout(resolve, 180))
    try {
      const participantIds = getSelectedQuestMemberIds()
      const result = completeMuseumQuestVisit({
        placeId: FAMILY_QUEST.placeId,
        questId: FAMILY_QUEST.id,
        participantIds,
        eventId: DEMO_MUSEUM_VISIT_EVENT_ID,
      })
      if (result.error) {
        setPhase('error')
        return
      }
      if (result.completed || result.state.quest.status === 'completed') {
        setPhase('completed')
        return
      }
      setPhase('error')
    } catch {
      setPhase('error')
    }
  }

  const goToCollection = () => {
    closeFamilyPanel()
    setActiveTab('collection')
  }

  const museumBadgeCount = earnedBadges.filter(
    (badge) =>
      badge.badgeId === BADGE_MUSEUM_TOGETHER_ID &&
      badge.questId === 'family-museum-quest',
  ).length

  const showCompleted = phase === 'completed' || alreadyDone
  const visitDate = quest.completedAt
  const savedMembers =
    quest.participantIds.length > 0
      ? quest.participantIds
      : [...QUEST_DEMO_MEMBERS]

  return (
    <section className="museum-quest" aria-labelledby="museum-quest-title">
      <header className="museum-quest__header">
        <button
          type="button"
          className="museum-quest__back"
          onClick={onBack}
          aria-label="Назад к вкладке Семья"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5M11 5l-7 7 7 7" />
          </svg>
        </button>
        <h1 id="museum-quest-title" className="museum-quest__title">
          Вместе в музей
        </h1>
      </header>

      <div className={`museum-quest__hero${showCompleted ? ' is-reward' : ''}`}>
        <img
          className="museum-quest__mark"
          src="/figma/museum-quest-mark.svg"
          alt=""
          width={100}
          height={100}
        />
        <p className="museum-quest__eyebrow">Семейное задание</p>
        <p className="museum-quest__lead">
          {showCompleted ? 'Квест выполнен' : 'Посетите музей вместе'}
        </p>
        {museum ? (
          <p className="museum-quest__place">
            <span className="museum-quest__venue">{museum.title}</span>
            <br />
            {museum.address}
          </p>
        ) : null}
        {showCompleted && visitDate ? (
          <p className="museum-quest__place museum-quest__visit">
            Визит: {formatVisitDate(visitDate)}
          </p>
        ) : null}
      </div>

      <div className="museum-quest__members" role="group" aria-label="Участники похода">
        {(showCompleted ? savedMembers : QUEST_CANDIDATE_MEMBERS).map((memberId) => {
          const person = getParticipantById(memberId)
          if (!person) return null
          const checked = showCompleted
            ? savedMembers.includes(person.id)
            : selected.has(person.id)
          return (
            <button
              key={person.id}
              type="button"
              role="checkbox"
              className={`museum-quest__member${checked ? ' museum-quest__member--selected' : ''}`}
              onClick={() => {
                if (showCompleted || phase === 'pending') return
                toggleQuestMember(person.id)
              }}
              aria-checked={checked}
              aria-disabled={showCompleted || phase === 'pending'}
              disabled={showCompleted || phase === 'pending'}
              aria-label={`${person.name}, ${person.role}`}
            >
              <img
                className="museum-quest__avatar"
                src={person.avatarSrc}
                alt=""
                width={48}
                height={48}
              />
              <span className="museum-quest__member-text">
                <span className="museum-quest__member-name">{person.name}</span>
                <span className="museum-quest__member-role">{person.role}</span>
              </span>
              <span
                className={`museum-quest__check${checked ? ' museum-quest__check--on' : ''}`}
                aria-hidden="true"
              >
                {checked ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5.5 12.25 4.25 4.25L18.5 7.5" />
                  </svg>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>

      {showCompleted ? (
        <p className="museum-quest__hint museum-quest__hint--ready" role="status">
          <Icon name="success" size={16} className="museum-quest__hint-icon" />
          Значок «Вместе в музей» в коллекции
          {museumBadgeCount > 0 ? ` · ${museumBadgeCount}` : ''}
        </p>
      ) : selectionStatus === 'ready' ? (
        <p className="museum-quest__hint museum-quest__hint--ready" role="status">
          <Icon name="success" size={16} className="museum-quest__hint-icon" />
          Идут в музей: {formatQuestMemberNames(selectedIds)}
        </p>
      ) : (
        <p className="museum-quest__hint" role="status">
          <Icon name="info" size={16} className="museum-quest__hint-icon" />
          {selectionStatus === 'need-adult'
            ? 'Добавьте взрослого — Анну'
            : selectionStatus === 'need-child'
              ? 'Выберите хотя бы одного ребёнка'
              : 'Выберите взрослого и хотя бы одного ребёнка'}
        </p>
      )}

      {phase === 'error' ? (
        <div className="museum-quest__error" role="alert">
          <p>Не удалось отметить визит</p>
          <button
            type="button"
            className="museum-quest__secondary"
            onClick={() => setPhase('confirm')}
          >
            Повторить
          </button>
        </div>
      ) : null}

      <div className="museum-quest__actions">
        {showCompleted ? (
          <button
            type="button"
            className="museum-quest__primary"
            onClick={goToCollection}
          >
            В коллекцию
          </button>
        ) : (
          <button
            type="button"
            className="museum-quest__primary"
            disabled={!membersReady || phase === 'pending'}
            aria-disabled={!membersReady || phase === 'pending'}
            onClick={onMarkVisit}
          >
            Отметить визит
          </button>
        )}
        <button
          type="button"
          className="museum-quest__secondary"
          onClick={openMuseumOnMap}
          disabled={phase === 'pending'}
        >
          <Icon name="map" size={18} />
          Показать на карте
        </button>
      </div>

      {phase === 'confirm' || phase === 'pending' ? (
        <div
          className="museum-quest-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
        >
          <div className="museum-quest-dialog__card">
            <div className="museum-quest-dialog__top">
              <h2 id={dialogTitleId} className="museum-quest-dialog__title">
                Подтвердить визит?
              </h2>
            </div>
            <p className="museum-quest-dialog__venue">
              {museum?.title ?? 'Музей квеста'}
            </p>
            <p className="museum-quest-dialog__meta">
              Участники:{' '}
              {formatQuestMemberNames(selectedIds)}
            </p>
            <p className="museum-quest-dialog__note">
              Подтверждение выполняется в приложении. Геопозиция и покупка визит
              не подтверждают.
            </p>
            {phase === 'pending' ? (
              <p className="museum-quest-dialog__pending" role="status">
                Отмечаем визит…
              </p>
            ) : null}
            <div className="museum-quest-dialog__actions">
              <button
                ref={confirmRef}
                type="button"
                className="museum-quest__primary"
                onClick={() => void runApproval()}
                disabled={phase === 'pending'}
              >
                Подтвердить
              </button>
              <button
                type="button"
                className="museum-quest__secondary"
                onClick={onCancelConfirm}
                disabled={phase === 'pending'}
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
