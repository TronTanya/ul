import type { ReactNode } from 'react'
import { APP_NAME, getCityById } from '../data/catalog'
import { Icon } from '../icons'
import { useAppNav } from '../state/AppNavContext'
import { useAuth } from '../state/AuthProvider'
import { NotificationIndicator } from '../ui'
import { BottomNav } from './BottomNav'
import { CitySelector } from './CitySelector'
import './AppShell.css'

type AppShellProps = {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const {
    activeTab,
    setActiveTab,
    cityId,
    openCitySelector,
    openFamilyPanel,
    overlay,
  } = useAppNav()
  const { isAuthenticated } = useAuth()
  const city = getCityById(cityId)
  const loginMode =
    !isAuthenticated && overlay === null && (activeTab === 'home' || activeTab === 'profile')

  return (
    <div className={['app-shell', loginMode ? 'app-shell--login' : ''].filter(Boolean).join(' ')}>
      <header className="app-shell__header">
        <div className="app-shell__brand">
          <span className="app-shell__mark" aria-hidden="true">
            <Icon name="check" size={18} className="app-shell__mark-icon" />
          </span>
          <div className="app-shell__titles">
            <p className="app-shell__title">{APP_NAME}</p>
            {loginMode ? (
              <p className="app-shell__city app-shell__city--static">Сбер ID</p>
            ) : (
              <button
                type="button"
                className="app-shell__city"
                onClick={openCitySelector}
                aria-haspopup="dialog"
                aria-label={`Город: ${city?.name ?? 'Якутск'}. Изменить`}
              >
                <span>{city?.name ?? 'Якутск'}</span>
                <Icon
                  name="chevron-down"
                  size={16}
                  tone="inactive"
                  className="app-shell__city-chevron"
                />
              </button>
            )}
          </div>
        </div>
        {!loginMode ? (
          <NotificationIndicator
            className="app-shell__bell"
            label="Семейные уведомления"
            onClick={() => openFamilyPanel('notifications')}
          />
        ) : null}
      </header>

      <main
        className={[
          'app-shell__main',
          overlay ? 'app-shell__main--overlay' : '',
          activeTab === 'map' && overlay === null ? 'app-shell__main--map' : '',
          loginMode ? 'app-shell__main--login' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        id="main-content"
      >
        {children}
      </main>

      {!loginMode ? (
        <BottomNav active={activeTab} onChange={setActiveTab} />
      ) : null}
      <CitySelector />
    </div>
  )
}
