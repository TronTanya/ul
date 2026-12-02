import { getPlaceById } from '@shared/data/catalog'
import type { PlaceCategory } from '@shared/data/types'
import {
  formatClock,
  formatRubFromKopecks,
  getParticipantById,
} from '@shared/data/family'
import { useAppNav } from '../../state/AppNavContext'
import { useFamilyPurchases } from '../../state/FamilyPurchaseProvider'
import { Icon } from '../../icons'
import { Icon3D, type Icon3DName } from '../../ui'
import { FamilyDetailShell } from './FamilyDetailShell'

const CATEGORY_ICON: Record<PlaceCategory, Icon3DName> = {
  cafe: 'food',
  bakery: 'coffee',
  museum: 'museum',
  shop: 'shopping',
  theatre: 'family',
  park: 'family',
}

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
      {purchaseViewState === 'ready' && purchases.length > 0 ? (
        <ul className="family-detail__card family-child-purchases__list family-child-purchases__list--figma">
          {purchases.map((item) => {
            const itemPlace = getPlaceById(item.placeId)
            return (
              <li key={item.id} className="family-child-purchases__item">
                <Icon3D
                  name={CATEGORY_ICON[itemPlace?.category ?? 'bakery']}
                  size={44}
                  className="family-child-purchases__icon"
                />
                <span className="family-child-purchases__copy">
                  <span className="family-child-purchases__place">
                    {item.placeTitle}
                  </span>
                  <span className="family-child-purchases__meta">
                    {itemPlace?.district ? `${itemPlace.district} · ` : null}
                    {formatClock(item.paidAt)}
                  </span>
                </span>
                <span className="family-child-purchases__amount">
                  {formatRubFromKopecks(item.amountKopecks)}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <article className="family-detail__card">
          {purchaseViewState === 'disabled' ? (
            <>
              <p className="family-detail__text">Покупки не предоставлены</p>
              <p className="family-detail__meta">
                Включите доступ к покупкам в настройках геопозиции.
              </p>
            </>
          ) : (
            <>
              <p className="family-detail__text">Покупок пока нет</p>
              <p className="family-detail__meta">
                У {member?.name ?? 'участника'} нет подтверждённых операций.
              </p>
            </>
          )}
        </article>
      )}

      {purchaseViewState === 'ready' && latestPurchase && place ? (
        <p className="family-purchases__last">
          Последняя операция: {place.address}
        </p>
      ) : null}

      <p className="family-purchases__note">
        <Icon name="info" size={16} className="family-purchases__note-icon" />
        <span>
          Просмотр записи не начисляет кофейную отметку и не запускает платёж.
          Доступ к покупкам не зависит от геопозиции телефона.
        </span>
      </p>
    </FamilyDetailShell>
  )
}
