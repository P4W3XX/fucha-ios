import * as Location from 'expo-location'
import { scheduleNotificationAsync } from 'expo-notifications'
import { defineTask } from 'expo-task-manager'
import { nearby, type Nearby } from './alerts'
import { tr } from './lang'
import { km } from './logic'
import { alerts, ask, getState } from './store'

const RADIUS = 200 // metry, tyle co na iPhonie
const TASK = 'miejsca', INSIDE = 'grand-favor-w-miejscach'
/** Miejsca, w których telefon już jest. Android przy każdym ustawieniu miejsc zgłasza je od nowa, a przypomnienie ma być tylko po wejściu. */
const inside = (): string[] => JSON.parse(localStorage.getItem(INSIDE) ?? '[]')
const setInside = (ids: string[]) => localStorage.setItem(INSIDE, JSON.stringify(ids))
let watched = ''

defineTask<{ eventType: Location.GeofencingEventType; region: Location.LocationRegion }>(TASK, async ({ data, error }) => {
  if (error) return void (watched = '') // telefon przestał pilnować, np. po wyłączeniu lokalizacji, więc następne ustawienie ma zacząć od nowa
  const id = data.region.identifier!, entered = data.eventType === Location.GeofencingEventType.Enter, was = inside().includes(id)
  if (entered === was) return
  setInside(entered ? [...inside(), id] : inside().filter((one) => one !== id))
  const place = entered && nearby(getState(), alerts.get()).find((one) => one.id === id)
  if (place) await scheduleNotificationAsync({ identifier: id, content: { title: place.title, body: place.body, sound: true }, trigger: { channelId: 'zadania' } })
})

/** Przypomnienia przy miejscach. Pilnuje ich sam telefon i budzi apkę po wejściu. */
export const watchPlaces = async (places: Nearby[]) => {
  const allowed = places.length > 0 && (await placeAccess()).exact
  const next = allowed ? JSON.stringify(places.map(({ id, at }) => [id, at]).sort()) : ''
  if (next === watched && next) return
  if (!allowed) {
    watched = ''
    setInside([])
    if ((await Location.getBackgroundPermissionsAsync()).granted && await Location.hasStartedGeofencingAsync(TASK)) await Location.stopGeofencingAsync(TASK)
    return
  }
  const { me } = getState(), known: string[] = JSON.parse(watched || '[]').map(([id]: [string]) => id)
  setInside(places.filter(({ id, at }) => inside().includes(id) || (!known.includes(id) && me && km(me, at) * 1000 < RADIUS)).map(({ id }) => id))
  await Location.startGeofencingAsync(TASK, places.map(({ id, at: [longitude, latitude] }) => ({ identifier: id, latitude, longitude, radius: RADIUS })))
  watched = next
}

/** Android budzi apkę przy miejscu tylko z dokładnym położeniem i ze zgodą „zawsze”. */
export const placeAccess = async () => {
  const { granted, android } = await Location.getForegroundPermissionsAsync()
  return { granted, accuracy: android?.accuracy, refused: false, exact: granted && android?.accuracy === 'fine' && (await Location.getBackgroundPermissionsAsync()).granted }
}
export const askPlaceAccess = async () => {
  if (!(await Location.requestForegroundPermissionsAsync()).granted) return placeAccess()
  const now = await placeAccess()
  if (now.exact || now.accuracy !== 'fine') return now
  // Tę zgodę daje się dopiero w ustawieniach telefonu, więc najpierw trzeba powiedzieć, co tam wybrać.
  const agreed = await new Promise<boolean>((next) => ask({
    title: tr('Potrzebna jeszcze jedna zgoda'), text: tr('Telefon ma pilnować miejsc zadań także wtedy, gdy apka jest zamknięta. Położenie zostaje na tym telefonie. W następnym oknie wybierz „Zawsze zezwalaj”.'),
    cancel: tr('Nie teraz'), choices: [{ label: tr('Dalej'), kind: 'main', run: () => next(true) }], cancelled: () => next(false),
  }))
  if (agreed) await Location.requestBackgroundPermissionsAsync()
  return { ...(await placeAccess()), refused: !agreed }
}
