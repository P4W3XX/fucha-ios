import { requireNativeModule } from 'expo'
import * as Location from 'expo-location'
import * as Notifications from 'expo-notifications'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, AppState, Linking } from 'react-native'
import type { Nearby, Reminder } from './logic'

const Near = requireNativeModule<{ schedule(id: string, title: string, body: string, lng: number, lat: number, radius: number): Promise<void> }>('Near')
const RADIUS = 200 // metry; przy mniejszym kole iPhone potrafi nie zauważyć wejścia

// Bez tego iPhone nie pokazuje powiadomienia, gdy apka jest akurat otwarta.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

let queue: Promise<unknown> = Promise.resolve()
let last: [Reminder[], Nearby[]] = [[], []]
/** Układa przypomnienia od nowa przy każdej zmianie zadań, więc skończone i usunięte same znikają. Po kolei, żeby dwie zmiany się nie przeplotły. */
export const syncReminders = (list: Reminder[], places: Nearby[]) => {
  last = [list, places]
  queue = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync()
    if (!(await Notifications.getPermissionsAsync()).granted) return // bez zgody iPhone odrzuca przypomnienia
    for (const { id, title, body, at } of list) {
      await Notifications.scheduleNotificationAsync({ identifier: id, content: { title, body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at } })
    }
    for (const { id, title, body, at } of places) await Near.schedule(id, title, body, at[0], at[1], RADIUS)
  }).catch((error) => console.warn('Nie udało się ustawić przypomnień', error))
}

/** `place`: przypomnienie w pobliżu potrzebuje też lokalizacji. */
export async function allowReminders(place = false) {
  const alerts = (await Notifications.requestPermissionsAsync()).granted
  const granted = alerts && (!place || (await Location.requestForegroundPermissionsAsync()).granted)
  syncReminders(...last) // bez zgody nic się wcześniej nie zapisało
  if (!granted) {
    Alert.alert(alerts ? 'Lokalizacja jest wyłączona' : 'Powiadomienia są wyłączone', 'Włącz w Ustawieniach, żeby dostać przypomnienie.', [
      { text: 'Nie teraz', style: 'cancel' }, { text: 'Ustawienia', onPress: () => Linking.openSettings() }])
  }
  return granted
}

/** Czy brak zgody blokuje przypomnienia. Sprawdza też po powrocie z Ustawień. */
export function useBlocked(place: boolean) {
  const [blocked, setBlocked] = useState(false)
  useFocusEffect(useCallback(() => {
    const check = async () => {
      const [alerts, location] = await Promise.all([Notifications.getPermissionsAsync(), Location.getForegroundPermissionsAsync()])
      setBlocked(!alerts.granted || (place && !location.granted))
    }
    check()
    const watch = AppState.addEventListener('change', check)
    return () => watch.remove()
  }, [place]))
  return blocked
}
