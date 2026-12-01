import { Icon, type IconName } from '../icons'
import { TABS, type TabId } from '../navigation/tabs'
import './BottomNav.css'

type BottomNavProps = {
  active: TabId
  onChange: (tab: TabId) => void
}

const TAB_ICONS: Record<TabId, IconName> = {
  home: 'home',
  map: 'map',
  collection: 'rewards',
  profile: 'profile',
}

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      {TABS.map((tab) => {
        const selected = tab.id === active

        return (
          <button
            key={tab.id}
            type="button"
            className={`bottom-nav__item${selected ? ' is-active' : ''}`}
            aria-label={tab.label}
            aria-current={selected ? 'page' : undefined}
            onClick={() => onChange(tab.id)}
          >
            <Icon
              name={TAB_ICONS[tab.id]}
              size={24}
              tone={selected ? 'active' : 'inactive'}
              className="bottom-nav__icon"
            />
            <span className="bottom-nav__label">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
