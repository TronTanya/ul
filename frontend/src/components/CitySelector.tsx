import { CITIES } from '@shared/data/catalog'
import { Icon } from '../icons'
import { useAppNav } from '../state/AppNavContext'
import { BottomSheet, StatusLabel } from '../ui'
import './CitySelector.css'

export function CitySelector() {
  const { cityId, setCityId, citySelectorOpen, closeCitySelector } = useAppNav()

  return (
    <BottomSheet
      open={citySelectorOpen}
      title="Город"
      titleId="city-selector-title"
      onClose={closeCitySelector}
      footer={
        <p className="city-selector__note">В MVP доступен только Якутск.</p>
      }
    >
      <ul className="city-selector__list">
        {CITIES.map((city) => {
          const selected = city.id === cityId
          const disabled = !city.availableInMvp

          return (
            <li key={city.id}>
              <button
                type="button"
                className={[
                  'city-selector__option',
                  selected ? 'is-selected' : '',
                  disabled ? 'is-disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => {
                  if (disabled) return
                  setCityId(city.id)
                  closeCitySelector()
                }}
              >
                <span className="city-selector__name">{city.name}</span>
                {disabled ? (
                  <StatusLabel tone="neutral">Скоро</StatusLabel>
                ) : selected ? (
                  <span className="city-selector__hint" aria-hidden="true">
                    <Icon name="check" size={20} tone="active" />
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
    </BottomSheet>
  )
}
