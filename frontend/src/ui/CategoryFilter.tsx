import { Icon } from '../icons'
import './CategoryFilter.css'

export type CategoryFilterOption<T extends string = string> = {
  id: T
  label: string
}

type CategoryFilterProps<T extends string> = {
  options: readonly CategoryFilterOption<T>[]
  value: T
  onChange: (id: T) => void
  label?: string
  className?: string
}

export function CategoryFilter<T extends string>({
  options,
  value,
  onChange,
  label = 'Категории',
  className = '',
}: CategoryFilterProps<T>) {
  return (
    <div
      className={['ui-filter', className].filter(Boolean).join(' ')}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            className={`ui-filter__chip${active ? ' is-active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(option.id)}
          >
            {active ? (
              <Icon name="check" size={16} className="ui-filter__check" />
            ) : null}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
