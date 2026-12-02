import { DEMO_FAMILY_NOTIFICATIONS } from '@shared/data/family'
import { FamilyDetailShell } from './FamilyDetailShell'

type NotificationsDetailProps = {
  onBack: () => void
}

export function NotificationsDetail({ onBack }: NotificationsDetailProps) {
  const items = DEMO_FAMILY_NOTIFICATIONS

  return (
    <FamilyDetailShell
      title="Уведомления"
      titleId="family-notifications-title"
      onBack={onBack}
    >
      <article className="family-detail__card">
        {items.length === 0 ? (
          <p className="family-detail__text">Уведомлений пока нет</p>
        ) : (
          <ul className="family-notifications">
            {items.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="family-detail__note">Лента семейных сообщений.</p>
      </article>
    </FamilyDetailShell>
  )
}
