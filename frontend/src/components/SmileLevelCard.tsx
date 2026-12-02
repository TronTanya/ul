import {
  STREAK_BADGE_DAYS,
  pluralDays,
  pluralPayments,
  type LevelInfo,
  type StreakInfo,
} from '@shared/state/activityLogic'
import { Icon } from '../icons'
import './SmileLevelCard.css'

type SmileLevelCardProps = {
  levelInfo: LevelInfo
  streakInfo: StreakInfo
  /** compact — строка на «Главной», full — блок с неделей в «Наградах». */
  variant?: 'compact' | 'full'
  /** Значок «Неделя улыбок» уже получен. */
  weekBadgeEarned?: boolean
  onClick?: () => void
}

const WEEKDAY = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

function weekdayOf(dayKey: string): string {
  return WEEKDAY[new Date(`${dayKey}T00:00:00Z`).getUTCDay()]
}

export function SmileLevelCard({
  levelInfo,
  streakInfo,
  variant = 'compact',
  weekBadgeEarned = false,
  onClick,
}: SmileLevelCardProps) {
  const { current, next, remaining, ratio } = levelInfo
  const streak = streakInfo.current
  const streakLabel = streak > 0 ? pluralDays(streak) : 'нет серии'
  const levelNote = next
    ? `Ещё ${pluralPayments(remaining)} до уровня ${next.level}`
    : 'Максимальный уровень — вы легенда!'

  const body = (
    <>
      <div className="smile-level__head">
        <span className="smile-level__medal" aria-hidden="true">
          {current.level}
        </span>
        <span className="smile-level__copy">
          <span className="smile-level__eyebrow">Уровень {current.level}</span>
          <span className="smile-level__title">{current.title}</span>
          <span className="smile-level__note">{levelNote}</span>
        </span>
        <span
          className={`smile-level__streak${streak > 0 ? ' is-active' : ''}${
            streakInfo.activeToday ? ' is-today' : ''
          }`}
          aria-label={`Серия: ${streakLabel}`}
        >
          <Icon name="flame" size={16} className="smile-level__flame" />
          {streak > 0 ? streak : 0}
        </span>
      </div>
      <span
        className="smile-level__bar"
        role="progressbar"
        aria-label="Прогресс до следующего уровня"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
      >
        <span className="smile-level__fill" style={{ width: `${ratio * 100}%` }} />
      </span>

      {variant === 'full' ? (
        <>
          <ol className="smile-level__week" aria-label="Оплаты улыбкой за 7 дней">
            {streakInfo.week.map((day) => (
              <li
                key={day.day}
                className={`smile-level__day${day.paid ? ' is-paid' : ''}${
                  day.isToday ? ' is-today' : ''
                }`}
              >
                <span className="smile-level__dot" aria-hidden="true">
                  {day.paid ? <Icon name="check" size={14} /> : null}
                </span>
                <span className="smile-level__weekday">
                  {day.isToday ? 'Сегодня' : weekdayOf(day.day)}
                </span>
                <span className="visually-hidden">
                  {day.paid ? 'была оплата' : 'без оплаты'}
                </span>
              </li>
            ))}
          </ol>
          <p className="smile-level__footer">
            {streak > 0
              ? `Серия ${streakLabel}${streakInfo.activeToday ? '' : ' — оплатите сегодня, чтобы не прервать'}.`
              : 'Оплатите улыбкой сегодня, чтобы начать серию.'}
            {streakInfo.best > streak ? ` Рекорд — ${pluralDays(streakInfo.best)}.` : ''}
            {weekBadgeEarned
              ? ' Значок «Неделя улыбок» получен.'
              : ` До значка «Неделя улыбок» — ${pluralDays(Math.max(STREAK_BADGE_DAYS - streak, 1))} подряд.`}
          </p>
        </>
      ) : null}
    </>
  )

  const className = `smile-level smile-level--${variant}`
  if (onClick) {
    return (
      <button type="button" className={`${className} is-interactive`} onClick={onClick}>
        {body}
      </button>
    )
  }
  return (
    <article className={className} aria-label="Уровень и серия">
      {body}
    </article>
  )
}
