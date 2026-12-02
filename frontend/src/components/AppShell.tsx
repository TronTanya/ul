import { useState, type ReactNode } from 'react'
import { APP_NAME, getCityById } from '@shared/data/catalog'
import { Icon } from '../icons'
import { TABS } from '../navigation/tabs'
import { useAppNav } from '../state/AppNavContext'
import { useAuth } from '../state/AuthProvider'
import { NotificationIndicator } from '../ui'
import { useNotificationFeed } from '../notifications/useNotifications'
import { BottomNav } from './BottomNav'
import { CitySelector } from './CitySelector'
import './AppShell.css'

type AppShellProps = {
  children: ReactNode
}

type ScreenDirection = 'none' | 'forward' | 'back' | 'push' | 'pop'

const TAB_ORDER: readonly string[] = TABS.map((tab) => tab.id)

/** Направление перехода: вкладки — по порядку, оверлеи — как стек iOS. */
function directionBetween(
  from: { tab: string; overlay: string | null },
  to: { tab: string; overlay: string | null },
): ScreenDirection {
  if (!from.overlay && to.overlay) return 'push'
  if (from.overlay && !to.overlay) return to.tab === from.tab ? 'pop' : 'forward'
  if (from.overlay && to.overlay) return 'push'
  const delta = TAB_ORDER.indexOf(to.tab) - TAB_ORDER.indexOf(from.tab)
  return delta < 0 ? 'back' : 'forward'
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
  const { unread } = useNotificationFeed()
  const city = getCityById(cityId)
  const loginMode =
    !isAuthenticated && overlay === null && (activeTab === 'home' || activeTab === 'profile')

  // Предыдущий экран храним в state (паттерн «значение из прошлого рендера»).
  const routeKey = `${loginMode ? 'login' : activeTab}:${overlay ?? ''}`
  const [route, setRoute] = useState({
    key: routeKey,
    tab: activeTab as string,
    overlay: overlay as string | null,
    direction: 'none' as ScreenDirection,
  })
  if (route.key !== routeKey) {
    setRoute({
      key: routeKey,
      tab: activeTab,
      overlay,
      direction: directionBetween(route, { tab: activeTab, overlay }),
    })
  }

  return (
    <div className={['app-shell', loginMode ? 'app-shell--login' : ''].filter(Boolean).join(' ')}>
      <header className="app-shell__header">
        <div className="app-shell__brand">
          <img
            className="app-shell__mark"
            src="/figma/logo-mark.svg"
            alt=""
            width={40}
            height={40}
            aria-hidden="true"
          />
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
            count={unread}
            label="Уведомления"
            onClick={() => openFamilyPanel('notifications')}
          />
        ) : null}
      </header>

      <main
        key={route.key}
        className={[
          'app-shell__main',
          route.direction !== 'none' ? `screen-enter--${route.direction}` : '',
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
