import { useState } from 'react'
import {
  getParticipantById,
  type DemoPhoneSnapshot,
} from '@shared/data/family'
import { useFamilyPhoneMap } from '../../map/useFamilyPhoneMap'
import './PhoneMiniMap.css'

type PhoneMiniMapProps = {
  snapshot: DemoPhoneSnapshot
  onOpen?: () => void
  /** Показывать слой MapGL (если ключ есть). */
  showMapLayer?: boolean
  memberName?: string
}

export function PhoneMiniMap({
  snapshot,
  onOpen,
  showMapLayer = true,
  memberName,
}: PhoneMiniMapProps) {
  const [retryToken, setRetryToken] = useState(0)
  const { containerRef, status } = useFamilyPhoneMap({
    snapshot,
    visible: showMapLayer,
    retryToken,
  })

  const name =
    memberName ??
    getParticipantById(snapshot.participantId)?.name ??
    'участника'
  const phoneLabel = `Телефон ${name}`

  const mapReady = showMapLayer && status.kind === 'ready'
  const mapError = showMapLayer && status.kind === 'error'
  const mapLoading = showMapLayer && status.kind === 'loading'

  const body = (
    <>
      <span className="phone-mini-map__stage">
        {showMapLayer ? (
          <span ref={containerRef} className="phone-mini-map__canvas-gl" />
        ) : null}

        {!mapReady ? (
          <span className="phone-mini-map__canvas" aria-hidden="true">
            <span className="phone-mini-map__river" />
            <span className="phone-mini-map__accuracy" />
            <span className="phone-mini-map__phone" title={phoneLabel} />
            <span className="phone-mini-map__partner" title="Партнёр" />
            <span className="phone-mini-map__label phone-mini-map__label--phone">
              {phoneLabel}
            </span>
            <span className="phone-mini-map__label phone-mini-map__label--partner">
              Партнёр
            </span>
          </span>
        ) : null}

        {mapLoading ? (
          <span className="phone-mini-map__status">Загружаем карту…</span>
        ) : null}
        {mapError ? (
          <span className="phone-mini-map__status phone-mini-map__status--error">
            {status.kind === 'error' ? status.message : null}
            {status.kind === 'error' && status.canRetry ? (
              <button
                type="button"
                className="phone-mini-map__retry"
                onClick={(event) => {
                  event.stopPropagation()
                  setRetryToken((token) => token + 1)
                }}
              >
                Повторить
              </button>
            ) : null}
          </span>
        ) : null}
      </span>
      <span className="phone-mini-map__caption">
        {mapReady ? `2ГИС · ${phoneLabel.toLowerCase()}` : `Схема · ${phoneLabel.toLowerCase()}`}
      </span>
    </>
  )

  if (!onOpen) {
    return <div className="phone-mini-map phone-mini-map--static">{body}</div>
  }

  return (
    <div
      className="phone-mini-map phone-mini-map--button"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      aria-label={`Геопозиция телефона ${name}. Открыть подробности`}
    >
      {body}
    </div>
  )
}
