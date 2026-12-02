import type { ChallengeView } from '@shared/state/challengeLogic'
import { Icon } from '../icons'
import { Icon3D, StatusLabel } from '../ui'
import { useWeeklyChallenges } from './useWeeklyChallenges'
import './WeeklyChallenges.css'

type ChallengeAction = (challenge: ChallengeView) => void

function ChallengeCard({ item, onOpen }: { item: ChallengeView; onOpen?: ChallengeAction }) {
  const percent = Math.round((item.current / item.target) * 100)
  return (
    <li>
      <button
        type="button"
        className={`challenge-card${item.done ? ' is-done' : ''}`}
        onClick={() => onOpen?.(item)}
        aria-label={`${item.title}: ${item.current} из ${item.target}${item.done ? ', выполнен' : ''}. Награда ${item.rewardBonuses} бонусов`}
      >
        <span className="challenge-card__top">
          <Icon3D name={item.icon} size={44} />
          <span className="challenge-card__titles">
            <span className="challenge-card__title">{item.title}</span>
            <span className="challenge-card__text">{item.description}</span>
          </span>
        </span>

        <span className="challenge-card__progress" aria-hidden="true">
          <span className="challenge-card__track">
            <span className="challenge-card__fill" style={{ width: `${percent}%` }} />
          </span>
          <span className="challenge-card__count">
            {item.current} из {item.target}
          </span>
        </span>

        <span className="challenge-card__foot">
          {item.done ? (
            <StatusLabel tone="success" icon="success">
              Выполнен · +{item.rewardBonuses} бонусов
            </StatusLabel>
          ) : (
            <span className="challenge-card__reward">
              Награда: +{item.rewardBonuses} бонусов
              {item.badgeId ? ' и значок' : ''}
            </span>
          )}
          <Icon name="chevron-right" size={16} tone="inactive" />
        </span>
      </button>
    </li>
  )
}

/** Блок «Челленджи недели» для экрана «Награды». */
export function WeeklyChallenges({ onOpen }: { onOpen?: ChallengeAction }) {
  const { items, doneCount, timeLeft, rewards, allDone } = useWeeklyChallenges()

  return (
    <section className="weekly-challenges" aria-labelledby="weekly-challenges-title">
      <div className="weekly-challenges__head">
        <h2 id="weekly-challenges-title" className="collection-screen__section">
          Челленджи недели
        </h2>
        <span className="weekly-challenges__deadline">
          <Icon name="history" size={14} />
          {timeLeft}
        </span>
      </div>

      <p className="weekly-challenges__summary">
        {allDone
          ? 'Все челленджи недели выполнены — значок «Челленджер недели» ваш!'
          : `Выполнено ${doneCount} из ${items.length}. Новые челленджи — каждый понедельник.`}
        {rewards.totalBonuses > 0 ? (
          <span className="weekly-challenges__total">
            Всего за челленджи: +{rewards.totalBonuses} бонусов
          </span>
        ) : null}
      </p>

      <ul className="weekly-challenges__list">
        {items.map((item) => (
          <ChallengeCard key={item.id} item={item} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  )
}

/** Компактная карточка для главного экрана. */
export function WeeklyChallengesTeaser({ onClick }: { onClick: () => void }) {
  const { items, doneCount, timeLeft } = useWeeklyChallenges()
  const next = items.find((item) => !item.done)

  return (
    <button type="button" className="challenge-teaser" onClick={onClick}>
      <span className="challenge-teaser__head">
        <span className="challenge-teaser__title">Челленджи недели</span>
        <span className="challenge-teaser__deadline">{timeLeft}</span>
      </span>
      <span className="challenge-teaser__dots" aria-hidden="true">
        {items.map((item) => (
          <span key={item.id} className={`challenge-teaser__dot${item.done ? ' is-done' : ''}`} />
        ))}
      </span>
      <span className="challenge-teaser__text">
        {next
          ? `${doneCount} из ${items.length} · дальше: «${next.title}» — ${next.current} из ${next.target}`
          : `Все ${items.length} выполнены — отличная неделя!`}
      </span>
      <Icon name="chevron-right" size={18} tone="inactive" className="challenge-teaser__chevron" />
    </button>
  )
}
