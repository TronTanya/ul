import { getPlaceById } from '@shared/data/catalog'
import {
  formatClock,
  formatRubFromKopecks,
  getParticipantById,
} from '@shared/data/family'
import { useAppNav } from '../../state/AppNavContext'
import { useFamilyPurchases } from '../../state/FamilyPurchaseProvider'
import { FamilyDetailShell } from './FamilyDetailShell'

type PurchaseDetailProps = {
  onBack: () => void
}

export function PurchaseDetail({ onBack }: PurchaseDetailProps) {
  const { familyMemberId } = useAppNav()
  const {
    getPurchaseViewStateFor,
    getPurchases,
    getLatestPurchase,
  } = useFamilyPurchases()

  const member = getParticipantById(familyMemberId)
  const purchaseViewState = getPurchaseViewStateFor(familyMemberId)
  const purchases = getPurchases(familyMemberId)
  const latestPurchase = getLatestPurchase(familyMemberId)
  const place = latestPurchase
    ? getPlaceById(latestPurchase.placeId)
    : undefined

  return (
    <FamilyDetailShell
      title={`Покупки · ${member?.name ?? 'ребёнок'}`}
      titleId="family-purchase-title"
      onBack={onBack}
    >
      <article className="family-detail__card">
        {purchaseViewState === 'disabled' ? (
          <>
            <p className="family-detail__text">Покупки не предоставлены</p>
            <p className="family-detail__meta">
              Включите доступ к покупкам в настройках геопозиции.
            </p>
          </>
        ) : null}

        {purchaseViewState === 'empty' ? (
          <>
            <p className="family-detail__text">Покупок пока нет</p>
            <p className="family-detail__meta">
              У {member?.name ?? 'участника'} нет подтверждённых операций.
            </p>
          </>
        ) : null}

        {purchaseViewState === 'ready' && purchases.length > 0 ? (
          <ul className="family-child-purchases__list">
            {purchases.map((item) => {
              const itemPlace = getPlaceById(item.placeId)
              return (
                <li key={item.id} className="family-child-purchases__item">
                  <span className="family-child-purchases__place">
                    {item.placeTitle}
                  </span>
                  <span className="family-child-purchases__meta">
                    {itemPlace?.district ? `${itemPlace.district} · ` : null}
                    {formatClock(item.paidAt)} ·{' '}
                    {formatRubFromKopecks(item.amountKopecks)}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : null}

        {purchaseViewState === 'ready' && latestPurchase && place ? (
          <p className="family-detail__meta">
            Последняя операция: {place.address}
          </p>
        ) : null}

        <p className="family-detail__note">
          Просмотр записи не начисляет кофейную отметку и не запускает платёж.
          Доступ к покупкам не зависит от геопозиции телефона.
        </p>
      </article>
    </FamilyDetailShell>
  )
}
