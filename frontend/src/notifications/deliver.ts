/**
 * Системные уведомления без платных сервисов:
 * - на телефоне (Capacitor) — локальные уведомления устройства;
 * - в браузере — встроенный Notification API.
 */
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { pluralDays } from '@shared/state/activityLogic'

export type NotificationPermission = 'granted' | 'denied' | 'prompt' | 'unsupported'

const STREAK_REMINDER_ID = 7001
const REMINDER_HOUR = 19

let nextId = 100

function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

export async function getPermission(): Promise<NotificationPermission> {
  if (isNative()) {
    const status = await LocalNotifications.checkPermissions()
    if (status.display === 'granted') return 'granted'
    if (status.display === 'denied') return 'denied'
    return 'prompt'
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'default') return 'prompt'
  return Notification.permission
}

export async function requestPermission(): Promise<NotificationPermission> {
  if (isNative()) {
    const status = await LocalNotifications.requestPermissions()
    return status.display === 'granted' ? 'granted' : 'denied'
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  const result = await Notification.requestPermission()
  return result === 'default' ? 'prompt' : result
}

/** Показывает уведомление сейчас, если пользователь разрешил. */
export async function deliverSystemNotification(
  title: string,
  body: string,
  options: { force?: boolean } = {},
): Promise<void> {
  try {
    if ((await getPermission()) !== 'granted') return
    if (isNative()) {
      nextId = (nextId % 6000) + 1
      await LocalNotifications.schedule({
        notifications: [{ id: nextId, title, body }],
      })
      return
    }
    // В открытой вкладке уведомление нужно только когда приложение не на экране.
    if (!options.force && document.visibilityState === 'visible' && document.hasFocus()) return
    new Notification(title, { body, icon: '/figma/logo-mark.svg', lang: 'ru' })
  } catch {
    // уведомление не обязательно — приложение работает и без него
  }
}

/**
 * Ежедневное напоминание о серии в 19:00 на телефоне — работает,
 * даже когда приложение закрыто. Если сегодня уже была оплата,
 * напоминание переносится на завтра.
 */
export async function scheduleStreakReminder(options: {
  streak: number
  paidToday: boolean
}): Promise<void> {
  if (!isNative()) return
  try {
    if ((await getPermission()) !== 'granted') return
    await LocalNotifications.cancel({ notifications: [{ id: STREAK_REMINDER_ID }] })
    if (options.streak <= 0) return
    const at = new Date()
    at.setHours(REMINDER_HOUR, 0, 0, 0)
    if (options.paidToday || at.getTime() <= Date.now()) at.setDate(at.getDate() + 1)
    await LocalNotifications.schedule({
      notifications: [
        {
          id: STREAK_REMINDER_ID,
          title: 'Не прервите серию',
          body: `Ваша серия — ${pluralDays(options.streak)}. Оплатите улыбкой сегодня, чтобы её сохранить.`,
          schedule: { at, allowWhileIdle: true },
        },
      ],
    })
  } catch {
    // напоминание не критично
  }
}

export const STREAK_REMINDER_HOUR = REMINDER_HOUR
