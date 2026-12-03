import { useState } from 'react'
import {
  getPlaceById,
  PLACE_MUSEUM_ID,
  PLACE_PARK_ID,
  PLACE_THEATRE_ID,
} from '@shared/data/catalog'
import { formatChildAge, KIDS_APP_CHILD } from '@shared/data/family'
import { Icon } from '../icons'
import { useAuth } from '../state/authContext'
import { BottomSheet, Button, StatusLabel } from '../ui'
import { Icon3D } from '../ui/Icon3D'
import type { FamilyQuest, FamilySnapshot } from './api'
import { useKidsLink } from './kidsLinkContext'
import { SBER_FAMILY_ID } from './KidsLinkProvider'
import './KidsLinkSection.css'

export const KIDS_QUESTS_ANCHOR = 'kids-quests'

/** Квесты, у которых есть место на карте. */
const QUEST_PLACE: Record<string, string> = {
  'museum-together': PLACE_MUSEUM_ID,
  'theatre-together': PLACE_THEATRE_ID,
  'park-together': PLACE_PARK_ID,
}

function kidsChild(snapshot: FamilySnapshot | null) {
  return snapshot?.members.find((m) => m.role === 'child') ?? null
}

function scrollToQuests() {
  document
    .getElementById(KIDS_QUESTS_ANCHOR)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/**
 * Алина — ребёнок из семьи в Сбер ID. Видна сразу после входа взрослого,
 * даже если ещё не открыла «Улыбку Kids».
 */
export function KidsChildRow() {
  const { isAuthenticated } = useAuth()
  const link = useKidsLink()
  if (!isAuthenticated) return null

  const member = kidsChild(link.snapshot)
  const name = member?.name ?? KIDS_APP_CHILD.name
  const age = formatChildAge(KIDS_APP_CHILD.ageYears)
  const where = member ? 'в «Улыбке Kids»' : 'через Сбер ID'
  const waiting = link.waitingForMe

  return (
    <button
      type="button"
      className="family-member-row kids-child-row"
      role="listitem"
      onClick={scrollToQuests}
      aria-label={`${name}, ребёнок, «Улыбка Kids». Показать совместные задания`}
    >
      <img
        className="family-member-row__avatar"
        src={KIDS_APP_CHILD.avatarSrc}
        alt=""
        width={56}
        height={56}
      />
      <span className="family-member-row__text">
        <span className="family-member-row__name">
          {name}
          <span className="kids-child-row__badge">Kids</span>
        </span>
        <span className="family-member-row__role">
          Ребёнок · {age} · {where}
        </span>
      </span>
      {waiting > 0 ? (
        <span className="kids-child-row__count" aria-label={`Ждут вас: ${waiting}`}>
          {waiting}
        </span>
      ) : null}
      <Icon
        name="chevron-right"
        size={18}
        tone="inactive"
        className="family-member-row__chevron"
      />
    </button>
  )
}

function questStatus(q: FamilyQuest, childName: string): string {
  if (q.status === 'done') return 'Выполнен'
  if (!q.parent.doneAt && !q.child.doneAt) return 'В процессе'
  if (!q.parent.doneAt) return 'Ждём вашего подтверждения'
  return `Ждём, когда ${childName} отметит свою часть`
}

function QuestIcon({ quest }: { quest: FamilyQuest }) {
  if (quest.templateId === 'museum-together') return <Icon3D name="museum" size={44} />
  return (
    <span className="icon-3d icon-3d--mint kids-card__emoji" aria-hidden="true">
      {quest.emoji}
    </span>
  )
}

function SharedQuestCard({ quest, childName }: { quest: FamilyQuest; childName: string }) {
  const link = useKidsLink()
  const placeId = QUEST_PLACE[quest.templateId]
  const place = placeId ? getPlaceById(placeId) : undefined
  const done = quest.status === 'done'
  const parts = [
    { who: childName, task: quest.childTask, doneAt: quest.child.doneAt, mine: false },
    { who: 'Вы', task: quest.parentTask, doneAt: quest.parent.doneAt, mine: true },
  ]

  return (
    <article className={`quest-card kids-card${done ? ' is-done' : ''}`}>
      <div className="quest-card__top">
        <h2 className="quest-card__title">{quest.title}</h2>
        <QuestIcon quest={quest} />
      </div>
      <p className="quest-card__text">{quest.description}</p>
      {place ? (
        <p className="quest-card__meta">
          Место: {place.title}
          <br />
          {place.address}
        </p>
      ) : null}
      <p className="quest-card__status">
        <span className="quest-card__status-dot" aria-hidden="true" />
        Статус: {questStatus(quest, childName)}
      </p>

      <ul className="kids-quest__parts">
        {parts.map((p) => (
          <li key={p.who} className={p.doneAt ? 'is-done' : ''}>
            <span className="kids-quest__mark" aria-hidden="true">
              {p.doneAt ? '✓' : '…'}
            </span>
            <span className="kids-quest__part-text">
              <strong>{p.who}</strong>
              <span>{p.task}</span>
            </span>
            <em>{p.doneAt ? 'Готово' : 'Ждём'}</em>
          </li>
        ))}
      </ul>

      {done ? (
        <StatusLabel tone="success" icon="success">
          Начислено +{quest.rewardBonuses} бонусов в «Улыбке Kids»
        </StatusLabel>
      ) : (
        <>
          <p className="kids-quest__reward">
            Награда: +{quest.rewardBonuses} бонусов в «Улыбке Kids»
          </p>
          <div className="quest-card__actions">
            {!quest.parent.doneAt ? (
              <Button
                fullWidth
                disabled={link.busy}
                onClick={() => void link.confirmPart(quest.id)}
              >
                Подтвердить мою часть
              </Button>
            ) : null}
            <button
              type="button"
              className="kids-card__cancel"
              disabled={link.busy}
              onClick={() => void link.cancel(quest.id)}
            >
              Отменить задание
            </button>
          </div>
        </>
      )}
    </article>
  )
}

/** Совместные задания с ребёнком из «Улыбки Kids» — в стиле карточки «Вместе в музей». */
export function KidsQuestCards() {
  const link = useKidsLink()
  const { isAuthenticated, profile } = useAuth()
  const [picker, setPicker] = useState(false)

  if (link.status === 'off') return null

  if (link.status !== 'linked' || !link.snapshot) {
    return (
      <section id={KIDS_QUESTS_ANCHOR} className="kids-quests" aria-label="Совместные задания">
        <h2 className="kids-quests__title">Совместные задания</h2>
        {link.status === 'loading' ? (
          <p className="kids-link__hint">Подключаемся к «Улыбке Kids»…</p>
        ) : (
          <>
            <p className="kids-link__hint">
              {link.offline
                ? 'Нет связи с сервером «Улыбки Kids».'
                : 'Подключите семью, чтобы давать ребёнку совместные задания.'}
            </p>
            {link.error ? (
              <p className="kids-link__error" role="alert">
                {link.error}
              </p>
            ) : null}
            {isAuthenticated ? (
              <Button fullWidth disabled={link.busy} onClick={() => void link.linkSber()}>
                Подключить семью из Сбер ID
              </Button>
            ) : null}
            <Button fullWidth variant="secondary" disabled={link.busy}
              onClick={() => void link.create(profile?.shortName ?? 'Взрослый')}>
              Создать семью по коду
            </Button>
          </>
        )}
      </section>
    )
  }

  const snapshot = link.snapshot
  const childName = kidsChild(snapshot)?.name ?? KIDS_APP_CHILD.name
  const active = snapshot.quests.filter((q) => q.status === 'active')
  const done = snapshot.quests.filter((q) => q.status === 'done').slice(0, 3)
  const running = new Set(active.map((q) => q.templateId))

  return (
    <section id={KIDS_QUESTS_ANCHOR} className="kids-quests" aria-label="Совместные задания">
      <div className="kids-quests__head">
        <h2 className="kids-quests__title">Совместные задания</h2>
        <span className="kids-quests__with">Ребёнок: {childName} · «Улыбка Kids»</span>
      </div>

      {snapshot.family.id === SBER_FAMILY_ID ? (
        <button type="button" className="kids-card__cancel" disabled={link.busy}
          onClick={() => void link.leave()}>
          Выйти из демо-семьи
        </button>
      ) : (
        <p className="kids-link__hint">Код для подключения в «Улыбке Kids» — <strong>{snapshot.family.code}</strong></p>
      )}

      {active.length === 0 ? (
        <p className="kids-link__hint">
          Пока нет заданий. Предложите первое — оно сразу появится в «Улыбке Kids».
        </p>
      ) : null}

      {active.map((q) => (
        <SharedQuestCard key={q.id} quest={q} childName={childName} />
      ))}

      {link.error ? (
        <p className="kids-link__error" role="alert">
          {link.error}
        </p>
      ) : null}

      <Button
        fullWidth
        variant="secondary"
        onClick={() => {
          link.loadTemplates()
          setPicker(true)
        }}
      >
        Новое совместное задание
      </Button>

      {done.map((q) => (
        <SharedQuestCard key={q.id} quest={q} childName={childName} />
      ))}

      {link.offline ? <p className="kids-link__hint">Нет связи с сервером семьи.</p> : null}

      <BottomSheet
        open={picker}
        title="Совместное задание"
        titleId="kids-quest-picker"
        onClose={() => setPicker(false)}
      >
        <ul className="kids-templates">
          {link.templates.length === 0 ? <li className="kids-link__hint">Загружаем…</li> : null}
          {link.templates.map((t) => {
            const isRunning = running.has(t.id)
            return (
              <li key={t.id}>
                <button
                  type="button"
                  className="kids-template"
                  disabled={isRunning || link.busy}
                  onClick={async () => {
                    if (await link.startQuest(t.id)) setPicker(false)
                  }}
                >
                  <span className="kids-template__emoji" aria-hidden="true">
                    {t.emoji}
                  </span>
                  <span className="kids-template__text">
                    <strong>{t.title}</strong>
                    <span>{isRunning ? 'Уже идёт' : `${childName}: ${t.childTask}`}</span>
                    <span>{isRunning ? '' : `Вам: ${t.parentTask}`}</span>
                  </span>
                  <em>+{t.rewardBonuses}</em>
                </button>
              </li>
            )
          })}
        </ul>
        {link.error ? <p className="kids-link__error">{link.error}</p> : null}
      </BottomSheet>
    </section>
  )
}
