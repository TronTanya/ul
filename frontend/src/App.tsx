import { App as CapApp } from '@capacitor/app'
import { useEffect } from 'react'
import { AppShell } from './components/AppShell'
import { type TabId } from './navigation/tabs'
import { AuthProvider } from './state/AuthProvider'
import { AppNavProvider } from './state/AppNavContext'
import { useAppNav } from './state/appNav'
import { FamilyLocationProvider } from './state/FamilyLocationProvider'
import { FamilyPurchaseProvider } from './state/FamilyPurchaseProvider'
import { AppStateProvider } from './state/AppStateProvider'
import { NotificationsBridge } from './notifications/NotificationsBridge'
import { trackAdultAppOpen, flushAdultAnalytics } from './kidsLink/analytics'
import { KidsLinkProvider } from './kidsLink/KidsLinkProvider'
import { ChallengeNotifier } from './challenges/ChallengeNotifier'
import { CoffeeScreen } from './screens/CoffeeScreen'
import { CollectionScreen } from './screens/CollectionScreen'
import { FamilyScreen } from './screens/FamilyScreen'
import { HomeScreen } from './screens/HomeScreen'
import { MapScreen } from './screens/MapScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import './App.css'

function renderTab(tab: TabId) {
  switch (tab) {
    case 'home':
      return <HomeScreen />
    case 'map':
      return <MapScreen />
    case 'collection':
      return <CollectionScreen />
    case 'profile':
      return <ProfileScreen />
  }
}

function AppContent() {
  const {
    activeTab,
    overlay,
    closeOverlay,
    familyPanel,
    closeFamilyPanel,
  } = useAppNav()

  useEffect(() => {
    void trackAdultAppOpen()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void flushAdultAnalytics()
    }
    const onOnline = () => void flushAdultAnalytics()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => {
    let removed = false
    const handle = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (overlay === 'coffee') {
        closeOverlay()
        return
      }
      if (overlay === 'family') {
        if (familyPanel) {
          closeFamilyPanel()
          return
        }
        closeOverlay()
        return
      }
      if (window.history.state?.ulybkaPlace || window.history.state?.ulybkaFamily) {
        window.history.back()
        return
      }
      if (canGoBack) {
        window.history.back()
      }
    })
    void handle.then((listener) => {
      if (removed) void listener.remove()
    })
    return () => {
      removed = true
      void handle.then((listener) => listener.remove())
    }
  }, [overlay, closeOverlay, familyPanel, closeFamilyPanel])

  return (
    <AppShell>
      {overlay === 'coffee' ? (
        <CoffeeScreen />
      ) : overlay === 'family' ? (
        <FamilyScreen />
      ) : (
        renderTab(activeTab)
      )}
    </AppShell>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppStateProvider>
        <FamilyLocationProvider>
          <FamilyPurchaseProvider>
            <NotificationsBridge />
            <KidsLinkProvider>
              <ChallengeNotifier />
              <AppNavProvider>
                <AppContent />
              </AppNavProvider>
            </KidsLinkProvider>
          </FamilyPurchaseProvider>
        </FamilyLocationProvider>
      </AppStateProvider>
    </AuthProvider>
  )
}
