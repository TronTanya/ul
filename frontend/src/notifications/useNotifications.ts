import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  deliverSystemNotification,
  getPermission,
  requestPermission,
  type NotificationPermission,
} from './deliver'
import {
  getNotifications,
  getUnreadCount,
  markAllRead,
  subscribeNotifications,
} from './store'

export function useNotificationFeed() {
  const items = useSyncExternalStore(subscribeNotifications, getNotifications, getNotifications)
  const unread = useSyncExternalStore(subscribeNotifications, getUnreadCount, getUnreadCount)
  return { items, unread, markAllRead }
}

export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission>('prompt')

  useEffect(() => {
    let alive = true
    void getPermission().then((value) => {
      if (alive) setPermission(value)
    })
    return () => {
      alive = false
    }
  }, [])

  const enable = useCallback(async () => {
    const result = await requestPermission()
    setPermission(result)
    if (result === 'granted') {
      await deliverSystemNotification(
        'Уведомления включены',
        'Сообщим о купонах, новых уровнях, значках и покупках детей.',
        { force: true },
      )
    }
    return result
  }, [])

  return { permission, enable }
}
