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
    </label>
  )
}
