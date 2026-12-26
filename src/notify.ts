import * as Notifications from 'expo-notifications'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { AppState, Linking } from 'react-native'
import { nearby, reminders, type Call } from './alerts'
import { tr } from './lang'
import { askPlaceAccess, placeAccess, watchPlaces } from './near'
import { alerts, ask, getState } from './store'

// Bez tego iPhone nie pokazuje powiadomienia, gdy apka jest akurat otwarta.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

const CHANNEL = 'zadania', android = process.env.EXPO_OS === 'android'
// Android wymaga kanału, zanim w ogóle zapyta o zgodę. Nazwę widać w ustawieniach telefonu.
// eslint-disable-next-line import/namespace -- stała jest, tylko lint nie widzi eksportu z tej biblioteki
if (android) Notifications.setNotificationChannelAsync(CHANNEL, { name: tr('Zadania'), importance: Notifications.AndroidImportance.HIGH, lightColor: '#ff86ae' })

let queue: Promise<unknown> = Promise.resolve()
/** Układa przypomnienia od nowa przy każdej zmianie zadań, więc skończone i usunięte same znikają. Po kolei, żeby dwie zmiany się nie przeplotły. */
export const syncReminders = () => queue = queue.then(async () => {
  await Notifications.cancelAllScheduledNotificationsAsync()
  if (!(await Notifications.getPermissionsAsync()).granted) return watchPlaces([]) // bez zgody iPhone odrzuca przypomnienia
  for (const { id, title, body, at } of reminders(getState(), alerts.get(), Date.now())) {
    await Notifications.scheduleNotificationAsync({ identifier: id, content: { title, body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL } })
  }
  await watchPlaces(nearby(getState(), alerts.get()))
}).catch((error) => console.warn('Nie udało się ustawić przypomnień', error))

const TOLD = 'grand-favor-powiadomione'
let telling: Promise<unknown> = Promise.resolve()
/** Daje znać o tym, co doszło od ostatniego razu. W otwartej apce nowości widać i tak, więc wtedy tylko je zapamiętuje. Po kolei, żeby dwa pobrania naraz nie powtórzyły tej samej wieści. */
export const announce = (all: Call[]) => telling = telling.then(async () => {
  const told: string[] = JSON.parse(localStorage.getItem(TOLD) ?? '[]')
  for (const id of told) if (!all.some((call) => call.id === id)) Notifications.dismissNotificationAsync(id).catch(() => {}) // obejrzane znika też z centrum powiadomień
  if (!android && AppState.currentState !== 'active') await new Promise((next) => setTimeout(next, 1000)) // otwierana właśnie apka dostaje zaległe wieści, zanim iPhone uzna ją za otwartą, a Android w schowanej apce wstrzymuje odliczanie
  if (AppState.currentState !== 'active') {
    await syncReminders()
    for (const { id, title, body } of all) {
      if (!told.includes(id)) await Notifications.scheduleNotificationAsync({ identifier: id, content: { title, body, sound: true }, trigger: android ? { channelId: CHANNEL } : null }).catch(() => {}) // bez zgody iPhone je odrzuca
    }
  }
  localStorage.setItem(TOLD, JSON.stringify(all.map((call) => call.id))) // na końcu, bo iPhone może zamknąć apkę w połowie, a wtedy następne sprawdzenie ma spróbować znowu
}).catch((error) => console.warn('Nie udało się dać znać o nowościach', error))

/** `place`: przypomnienie w pobliżu potrzebuje też lokalizacji. */
export async function allowReminders(place = false) {
  const allowed = (await Notifications.requestPermissionsAsync()).granted
  const location = allowed && place ? await askPlaceAccess() : undefined
  const granted = allowed && (!location || location.exact)
  syncReminders() // bez zgody nic się wcześniej nie zapisało
  if (!granted && !location?.refused) {
    ask({ title: location?.granted ? tr('Dokładne położenie jest wyłączone') : allowed ? tr('Lokalizacja jest wyłączona') : tr('Powiadomienia są wyłączone'), text: tr('Włącz w Ustawieniach, żeby dostać przypomnienie.'), cancel: tr('Nie teraz'),
      choices: [{ label: tr('Ustawienia'), kind: 'main', run: () => Linking.openSettings() }] })
  }
  return granted
}

/** Czy przypomnienia mają potrzebne zgody. Sprawdza też po powrocie z Ustawień. */
export function useAllowed() {
  const [allowed, setAllowed] = useState({ time: false, place: false })
  useFocusEffect(useCallback(() => {
    const check = async () => {
      const [notes, location] = await Promise.all([Notifications.getPermissionsAsync(), placeAccess()])
      setAllowed({ time: notes.granted, place: notes.granted && location.exact })
    }
    check()
    const watch = AppState.addEventListener('change', check)
    return () => watch.remove()
  }, []))
  return allowed
}
