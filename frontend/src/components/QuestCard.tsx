import { FAMILY_QUEST, getPlaceById } from '@shared/data/catalog'
import { useAppState } from '../state/AppStateProvider'
import './QuestCard.css'

type QuestCardProps = {
  onOpen: () => void
}

export function QuestCard({ onOpen }: QuestCardProps) {
  const museum = getPlaceById(FAMILY_QUEST.placeId)
  const { questStatusLabel, hasMuseumBadge, quest } = useAppState()

  return (
    <article className="quest-teaser">
      <div className="quest-teaser__top">
        <div>
          <h2 className="quest-teaser__title">{FAMILY_QUEST.title}</h2>
          <p className="quest-teaser__place">{museum?.title}</p>
        </div>
      </div>

      <p className="quest-teaser__text">{FAMILY_QUEST.description}</p>

      <div className="quest-teaser__footer">
        <p className="quest-teaser__meta">
          Статус: {questStatusLabel}
          {hasMuseumBadge ? ' · значок получен' : ''}
          {quest.status === 'in_progress' ? ' · подтвердите визит' : ''}
        </p>
        <button type="button" className="quest-teaser__cta" onClick={onOpen}>
          К квесту
        </button>
      </div>
    </article>
  )
}
