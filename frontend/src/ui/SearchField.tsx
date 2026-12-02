import type { InputHTMLAttributes } from 'react'
import { Icon } from '../icons'
import './SearchField.css'

type SearchFieldProps = {
  value: string
  onChangeValue: (value: string) => void
  placeholder?: string
  label?: string
  className?: string
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>

export function SearchField({
  value,
  onChangeValue,
  placeholder = 'Поиск',
  label = 'Поиск',
  className = '',
  ...rest
}: SearchFieldProps) {
  return (
    <label className={['ui-search', className].filter(Boolean).join(' ')}>
      <span className="visually-hidden">{label}</span>
      <Icon name="search" size={20} tone="inactive" className="ui-search__icon" />
      <input
        className="ui-search__input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChangeValue(event.target.value)}
        autoComplete="off"
        {...rest}
      />
      {value ? (
        <button
          type="button"
          className="ui-search__clear"
          aria-label="Очистить поиск"
          onClick={(event) => {
            event.preventDefault()
            onChangeValue('')
          }}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      ) : null}
    </label>
  )
}
