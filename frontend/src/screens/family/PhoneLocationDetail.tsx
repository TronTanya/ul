import { getPlaceById } from '@shared/data/catalog'
import { getParticipantById } from '@shared/data/family'
import { useAppNav } from '../../state/AppNavContext'
import { useFamilyLocation } from '../../state/FamilyLocationProvider'
import { FamilyDetailShell } from './FamilyDetailShell'
import { PhoneMiniMap } from './PhoneMiniMap'

type PhoneLocationDetailProps = {
  onBack: () => void
}

export function PhoneLocationDetail({ onBack }: PhoneLocationDetailProps) {
  const { familyMemberId } = useAppNav()
  const {
    getViewState,
    getSnapshot,
    getAgeLabel,
    refreshPending,
    refreshDemoPosition,
    sharingEnabled,
    setSelectedParticipantId,
  } = useFamilyLocation()

  const member = getParticipantById(familyMemberId)
  const memberName = member?.name ?? 'участника'
  const viewState = getViewState(familyMemberId)
  const snapshot = getSnapshot(familyMemberId)
  const ageLabel = getAgeLabel(familyMemberId)

  const partner = snapshot
    ? getPlaceById(snapshot.nearbyPlaceId)
    : undefined

  return (
    <FamilyDetailShell
      title="Геопозиция телефона"
      titleId="family-location-title"
      onBack={onBack}
    >
      <article className="family-detail__card">
        {viewState === 'hidden' ? (
          <>
            <p className="family-detail__text">
              Геопозиция скрыта. Включите доступ в настройках геопозиции.
            </p>
            <p className="family-detail__note">
              Точка, круг точности и время снимка не показываются, пока доступ
              выключен.
            </p>
          </>
        ) : null}

        {viewState === 'unavailable' ? (
          <>
            <p className="family-detail__text">Позиция недоступна</p>
            <p className="family-detail__meta">
              Снимок телефона {memberName} сейчас недоступен.
            </p>
          </>
        ) : null}

        {(viewState === 'fresh' || viewState === 'stale') && snapshot ? (
          <>
            <PhoneMiniMap snapshot={snapshot} memberName={memberName} />
            <p
              className={`family-detail__meta${viewState === 'stale' ? ' family-location-stale' : ''}`}
            >
              {ageLabel}
            </p>
            <p className="family-detail__text" style={{ marginTop: '0.75rem' }}>
              Телефон {memberName} · точность ±
              {Math.round(snapshot.accuracyM)} м
            </p>
            <p className="family-detail__meta">
              Координаты: {snapshot.latitude.toFixed(4)},{' '}
              {snapshot.longitude.toFixed(4)}
            </p>
            <p className="family-detail__meta">
              Зелёная метка — партнёр «{partner?.title ?? 'место'}». Совпадение
              точек не подтверждает визит.
            </p>
          </>
        ) : null}

        {sharingEnabled ? (
          <button
            type="button"
            className="family-location-refresh"
            onClick={() => {
              setSelectedParticipantId(familyMemberId)
              void refreshDemoPosition(familyMemberId)
            }}
            disabled={refreshPending}
          >
            {refreshPending ? 'Обновляем…' : 'Обновить позицию'}
          </button>
        ) : null}

        <p className="family-detail__note">
          Это не «Где я?» с вкладки «Карта». Позиция текущего устройства сюда не
          подставляется. Открытие экрана само по себе время снимка не меняет.
        </p>
      </article>
    </FamilyDetailShell>
  )
}
