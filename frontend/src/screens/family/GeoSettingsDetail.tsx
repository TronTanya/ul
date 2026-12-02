import { getParticipantById } from '@shared/data/family'
import { useAppNav } from '../../state/AppNavContext'
import { useFamilyLocation } from '../../state/FamilyLocationProvider'
import { useFamilyPurchases } from '../../state/FamilyPurchaseProvider'
import { Icon } from '../../icons'
import { FamilyDetailShell } from './FamilyDetailShell'

type GeoSettingsDetailProps = {
  onBack: () => void
}

export function GeoSettingsDetail({ onBack }: GeoSettingsDetailProps) {
  const { familyMemberId } = useAppNav()
  const { sharingEnabled, setSharingEnabled } = useFamilyLocation()
  const {
    purchaseAccessEnabled,
    setPurchaseAccessEnabled,
    clearSelectedMemberHistory,
    seedSelectedMemberPurchase,
    getPurchaseViewStateFor,
    setSelectedParticipantId,
  } = useFamilyPurchases()

  const member = getParticipantById(familyMemberId)
  const memberName = member?.name ?? 'ребёнка'
  const purchaseViewState = getPurchaseViewStateFor(familyMemberId)

  return (
    <FamilyDetailShell
      title="Настройки геопозиции"
      titleId="family-settings-title"
      onBack={onBack}
    >
      <article className="family-detail__card">
        <p className="family-detail__text">
          В профиле ребёнка показывается геопозиция его телефона — отдельный
          статус участника семьи.
        </p>
        <p className="family-detail__meta">
          Кнопка «Где я?» на «Карте» относится только к текущему устройству и сюда
          не подмешивается.
        </p>
        <label className="family-settings-toggle">
          <span>
            Доступ к геопозиции детей
            <span className="family-settings-toggle__hint">
              Включение показывает снимки позиций в профилях.
            </span>
          </span>
          <input
            type="checkbox"
            checked={sharingEnabled}
            onChange={(event) => setSharingEnabled(event.target.checked)}
            aria-label="Доступ к геопозиции"
          />
        </label>
        <p className="family-detail__note family-settings__info">
          <Icon name="info" size={16} className="family-settings__info-icon" />
          <span>
            При выключении точка, круг точности и время сразу скрываются.
            Поздний ответ не вернёт позицию. Фонового сбора реальной позиции нет.
          </span>
        </p>
      </article>

      <article className="family-detail__card">
        <h2 className="family-settings__title">Доступ к покупкам детей</h2>
        <p className="family-detail__meta">
          Не зависит от геопозиции. Выбран профиль: {memberName}.
        </p>
        <label className="family-settings-toggle">
          <span>
            Показывать покупки
            <span className="family-settings-toggle__hint">
              Сейчас:{' '}
              {purchaseViewState === 'disabled'
                ? 'доступ выключен'
                : purchaseViewState === 'empty'
                  ? 'покупок нет'
                  : 'есть покупки'}
            </span>
          </span>
          <input
            type="checkbox"
            checked={purchaseAccessEnabled}
            onChange={(event) =>
              setPurchaseAccessEnabled(event.target.checked)
            }
            aria-label="Доступ к покупкам"
          />
        </label>
        <span className="family-settings__demo">Пример</span>
        <div className="family-settings-sim">
          <button
            type="button"
            className="family-settings-sim__btn"
            onClick={() => {
              setSelectedParticipantId(familyMemberId)
              seedSelectedMemberPurchase()
            }}
          >
            Добавить покупку {memberName}
          </button>
          <button
            type="button"
            className="family-settings-sim__btn family-settings-sim__btn--ghost"
            onClick={() => {
              setSelectedParticipantId(familyMemberId)
              clearSelectedMemberHistory()
            }}
          >
            Очистить историю
          </button>
        </div>
      </article>
    </FamilyDetailShell>
  )
}
