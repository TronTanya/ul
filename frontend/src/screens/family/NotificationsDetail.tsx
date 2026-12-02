import { useEffect, useState } from 'react'
import { Icon } from '../../icons'
import { Icon3D, type Icon3DName } from '../../ui'
import type { AppNotificationKind } from '../../notifications/store'
import {
  useNotificationFeed,
  useNotificationPermission,
} from '../../notifications/useNotifications'
import { FamilyDetailShell } from './FamilyDetailShell'

type NotificationsDetailProps = {
  onBack: () => void
}

const KIND_ICON: Record<AppNotificationKind, Icon3DName> = {
  coupon: 'coffee',
  level: 'gift',
  badge: 'gift',
  family: 'family',
  streak: 'clock',
  challenge: 'gift',
  system: 'help',
}

function formatWhen(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const time = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  const sameDay = date.toDateString() === now.toDateString()
  if (sameDay) return `Сегодня, ${time}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return `Вчера, ${time}`
  return `${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}, ${time}`
}

export function NotificationsDetail({ onBack }: NotificationsDetailProps) {
  const { items, markAllRead } = useNotificationFeed()
  const { permission, enable } = useNotificationPermission()
  // Подсвечиваем то, что было непрочитанным в момент открытия.
  const [freshIds] = useState(() => new Set(items.filter((item) => !item.read).map((item) => item.id)))

  useEffect(() => {
    markAllRead()
  }, [markAllRead, items.length])

  return (
    <FamilyDetailShell
      title="Уведомления"
      titleId="family-notifications-title"
      onBack={onBack}
    >
      {permission !== 'unsupported' && permission !== 'granted' ? (
        <article className="family-detail__card notify-permission">
          <span className="notify-permission__icon" aria-hidden="true">
            <Icon name="notifications" size={22} />
          </span>
          <div className="notify-permission__copy">
            <p className="notify-permission__title">Получайте уведомления</p>
            <p className="notify-permission__text">
              {permission === 'denied'
                ? 'Уведомления запрещены. Разрешите их для «Улыбки» в настройках браузера или телефона.'
                : 'Бесплатно: купон готов, новый уровень, значки, покупки детей и напоминание о серии.'}
            </p>
            {permission === 'prompt' ? (
              <button type="button" className="notify-permission__btn" onClick={() => void enable()}>
                Включить уведомления
              </button>
            ) : null}
          </div>
        </article>
      ) : null}

      {items.length === 0 ? (
        <article className="family-detail__card family-notifications__empty">
          <span className="family-notifications__art" aria-hidden="true">
            <img src="/figma/icon3d-bell.svg" alt="" width={40} height={44} />
          </span>
          <p className="family-notifications__empty-title">Уведомлений пока нет</p>
          <p className="family-detail__note">Лента семейных сообщений.</p>
        </article>
      ) : (
        <ul className="notify-feed" aria-label="Лента уведомлений">
          {items.map((item) => (
            <li
              key={item.id}
              className={`notify-feed__item${freshIds.has(item.id) ? ' is-new' : ''}`}
            >
              <Icon3D name={KIND_ICON[item.kind]} size={44} />
              <div className="notify-feed__copy">
                <p className="notify-feed__title">{item.title}</p>
                <p className="notify-feed__body">{item.body}</p>
                <p className="notify-feed__time">{formatWhen(item.at)}</p>
              </div>
              {freshIds.has(item.id) ? (
                <span className="notify-feed__dot" aria-label="Новое" />
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {permission === 'granted' ? (
        <p className="notify-permission__ok">
          <Icon name="success" size={16} />
          Уведомления включены на этом устройстве
        </p>
      ) : null}
    </FamilyDetailShell>
  )
}
