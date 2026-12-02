import { useEffect } from 'react'
import {
  formatChildAge,
  formatClock,
  formatRubFromKopecks,
  getFamilyChildById,
} from '@shared/data/family'
import { Icon } from '../../icons'
import { useAppNav } from '../../state/AppNavContext'
import { useFamilyLocation } from '../../state/FamilyLocationProvider'
import { useFamilyPurchases } from '../../state/FamilyPurchaseProvider'
import { Button, TransactionCard } from '../../ui'
import { FamilyDetailShell } from './FamilyDetailShell'
import { PhoneMiniMap } from './PhoneMiniMap'

type ParticipantDetailProps = {
  onBack: () => void
}

export function ParticipantDetail({ onBack }: ParticipantDetailProps) {
  const { familyMemberId, openFamilyPanel } = useAppNav()
  const {
    getSnapshot,
    getViewState,
    getAgeLabel,
    setSelectedParticipantId: setLocationMember,
  } = useFamilyLocation()
  const {
    getPurchases,
    getLatestPurchase,
    getPurchaseViewStateFor,
    setSelectedParticipantId: setPurchaseMember,
  } = useFamilyPurchases()

  const child = getFamilyChildById(familyMemberId)

  useEffect(() => {
    if (!familyMemberId) return
    setLocationMember(familyMemberId)
    setPurchaseMember(familyMemberId)
  }, [familyMemberId, setLocationMember, setPurchaseMember])

  if (!child) return null

  const age = formatChildAge(child.ageYears)
  const viewState = getViewState(child.id)
  const snapshot = getSnapshot(child.id)
  const ageLabel = getAgeLabel(child.id)
  const purchaseViewState = getPurchaseViewStateFor(child.id)
  const latestPurchase = getLatestPurchase(child.id)
  const purchases = getPurchases(child.id)

  return (
    <FamilyDetailShell
      title={child.name}
      titleId="family-participant-title"
      onBack={onBack}
    >
      <article className="family-detail__card">
        <div className="family-participant-detail">
          <img
            className="family-participant-detail__avatar"
            src={child.avatarSrc}
            alt={child.avatarAlt}
            width={96}
            height={96}
          />
          <div>
            <p className="family-participant-detail__role">
              {age ? `${child.role} · ${age}` : child.role}
            </p>
            <p className="family-detail__meta" style={{ marginTop: '0.35rem' }}>
              {child.bio}
            </p>
          </div>
        </div>
      </article>

      <article className="family-card">
        <div className="family-card__top">
          <h2 className="family-card__title">Геопозиция телефона</h2>
        </div>

        {viewState === 'hidden' ? (
          <p className="family-card__meta">
            Геопозиция скрыта. Включите доступ в настройках.
          </p>
        ) : null}

        {viewState === 'unavailable' ? (
          <p className="family-card__meta">Позиция недоступна</p>
        ) : null}

        {(viewState === 'fresh' || viewState === 'stale') && snapshot ? (
          <>
            <PhoneMiniMap
              snapshot={snapshot}
              memberName={child.name}
              onOpen={() =>
                openFamilyPanel('location', { memberId: child.id })
              }
            />
            <p
              className={`family-card__meta${viewState === 'stale' ? ' family-location-stale' : ''}`}
            >
              {ageLabel}
            </p>
          </>
        ) : null}

        <Button
          variant="tertiary"
          className="family-card__link"
          onClick={() => openFamilyPanel('location', { memberId: child.id })}
        >
          Геопозиция телефона
        </Button>
      </article>

      <TransactionCard
        title="Последняя покупка"
        placeTitle={
          purchaseViewState === 'ready' ? latestPurchase?.placeTitle : null
        }
        amountLabel={
          purchaseViewState === 'ready' && latestPurchase
            ? formatRubFromKopecks(latestPurchase.amountKopecks)
            : null
        }
        timeLabel={
          purchaseViewState === 'ready' && latestPurchase
            ? formatClock(latestPurchase.paidAt)
            : null
        }
        emptyLabel={
          purchaseViewState === 'disabled'
            ? 'Покупки не предоставлены'
            : 'Покупок пока нет'
        }
        onClick={() => openFamilyPanel('purchase', { memberId: child.id })}
      />

      {purchaseViewState === 'ready' && purchases.length > 1 ? (
        <article className="family-detail__card family-child-purchases">
          <h2 className="family-card__title">Покупки</h2>
          <ul className="family-child-purchases__list">
            {purchases.map((item) => (
              <li key={item.id} className="family-child-purchases__item">
                <span className="family-child-purchases__place">
                  {item.placeTitle}
                </span>
                <span className="family-child-purchases__meta">
                  {formatClock(item.paidAt)} ·{' '}
                  {formatRubFromKopecks(item.amountKopecks)}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="family-child-purchases__more"
            onClick={() => openFamilyPanel('purchase', { memberId: child.id })}
          >
            Все покупки
            <Icon name="chevron-right" size={16} tone="inactive" />
          </button>
        </article>
      ) : null}
    </FamilyDetailShell>
  )
}
