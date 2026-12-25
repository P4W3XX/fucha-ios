import { useSyncExternalStore } from 'react'
import { splitAlerts, type Alerts } from './alerts'
import { tr } from './lang'
import { bond, completeTask, profileOf, restore, type LngLat, type Profile, type State, type Task } from './logic'

/** Bez konta dane są tylko na tym telefonie. Z kontem prawdziwe są na serwerze, a tu leży kopia, żeby apka otwierała się od razu. „fucha” to stara nazwa apki, a zostaje, bo inaczej przepadłyby zapisane zadania. */
const GUEST = 'fucha', ACCOUNT = 'grand-favor-konto'
const key = () => (localStorage.getItem(ACCOUNT) === null ? GUEST : ACCOUNT)

function load(): State {
  const saved = localStorage.getItem(key())
  try {
    if (saved) return restore(JSON.parse(saved))
  } catch {
    localStorage.setItem(`${key()}-uszkodzone`, saved!) // następny zapis nadpisze dane, a stąd da się je jeszcze odzyskać
  }
  return { people: [], tasks: [] }
}

export function store<T>(value: T) {
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
  return {
    get: () => value,
    set: (next: T) => { value = next; listeners.forEach((listener) => listener()) },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}

const app = store(load())
/** Czy ten telefon jest zalogowany. */
export const signedIn = store(key() === ACCOUNT)
export const showAccount = () => signedIn.set(key() === ACCOUNT)
const reload = () => app.set({ ...load(), me: app.get().me })
export const useApp = app.use
export const getState = app.get
type Send = (before: State, after: State, doneId?: string) => void
/** Wysyłanie zmian na serwer, ustawiane po zalogowaniu. */
let send: Send | undefined
export const setSend = (next: Send | undefined) => { send = next }

/** doneId: zadanie, które znika, bo jest zrobione, a nie usunięte */
export const update = (change: (state: State) => State, doneId?: string) => {
  const before = app.get()
  keep(change(before))
  send?.(before, app.get(), doneId)
}
/** Zapis tylko tutaj, bez wysyłania. */
export const keep = (next: State) => {
  app.set(next)
  try {
    localStorage.setItem(key(), JSON.stringify({ ...app.get(), me: undefined })) // lokalizacji nie zapisujemy
  } catch {
    if (key() === GUEST) tell(tr('Nie udało się zapisać'), tr('Skończyło się miejsce na telefonie. Po zamknięciu apki ta zmiana zniknie.'))
  }
}

const ALERTS = 'grand-favor-przypomnienia'
/** Przypomnienia o godzinie i przy miejscu. */
export const alerts = store<Alerts>(JSON.parse(localStorage.getItem(ALERTS) ?? '{}'))
const keepAlerts = (next: Alerts) => { alerts.set(next); localStorage.setItem(ALERTS, JSON.stringify(next)) }
/** Przy okazji znikają przypomnienia zadań, których już nie ma. */
export const saveAlert = (id: string, change: Alerts[string]) =>
  keepAlerts(Object.fromEntries(Object.entries({ ...alerts.get(), [id]: { ...alerts.get()[id], ...change } }).filter(([task]) => app.get().tasks.some((t) => t.id === task))))

const old = splitAlerts(app.get())
if (old) { keepAlerts({ ...old.alerts, ...alerts.get() }); keep(old.state) }

/** Dane bez konta, żeby przenieść je na konto. */
export const guest = (): State => (key() === GUEST ? app.get() : { people: [], tasks: [] })
export const openAccount = () => {
  if (key() === ACCOUNT) return
  localStorage.setItem(ACCOUNT, JSON.stringify({ people: [], tasks: [], started: true }))
  reload()
}
export const closeAccount = () => {
  if (key() === GUEST) return
  localStorage.removeItem(ACCOUNT)
  localStorage.removeItem(`${ACCOUNT}-uszkodzone`)
  keepAlerts({})
  reload()
  showAccount()
}
export const clearGuest = () => localStorage.removeItem(GUEST)

export type Maps = 'google' | 'apple'
const MAPS = 'grand-favor-mapy'
const savedMaps = localStorage.getItem(MAPS)
/** Mapy, w których otwiera się trasa, '' = jeszcze nie wybrane. Na telefonie, a nie na koncie, bo telefon i komputer mogą mieć inne. */
export const maps = store<Maps | ''>(savedMaps === 'google' || savedMaps === 'apple' ? savedMaps : '')
export const saveMaps = (next: Maps | '') => { maps.set(next); localStorage.setItem(MAPS, next) }

const TOUR = 'grand-favor-samouczek'
/** Czy pokazać samouczek. Zapisane, bo po założeniu konta trzeba czasem najpierw potwierdzić e-mail. */
export const tour = store(localStorage.getItem(TOUR) !== null)
export const setTour = (on: boolean) => { tour.set(on); if (on) localStorage.setItem(TOUR, 'tak'); else localStorage.removeItem(TOUR) }

/** Bez zapisu na dysk, bo lokalizacja zmienia się co chwilę. */
export const setMe = (me: LngLat | undefined) => app.set({ ...app.get(), me })

export const saveProfile = (change: Partial<Profile>) => update((state) => ({ ...state, profile: { ...profileOf(state), ...change } }))

/** Ostatnio wykonane zadanie, dla napisu na ekranie. level: nowy poziom relacji */
export const done = store<{ title: string; name?: string; level?: string } | undefined>(undefined)
export const finish = (task: Task) => {
  const fan = () => app.get().people.find((p) => p.id === task.fan)
  const before = bond(fan()?.hearts ?? 0)
  update((state) => completeTask(state, task), task.id)
  const after = fan(), now = bond(after?.hearts ?? 0)
  done.set({ title: task.title, name: after?.name, ...(now.level > before.level && { level: now.name }) })
}

/** Miejsce pod celownikiem. Podstawia je mapa, a czyta formularz zadania. near: mapa jest na tyle blisko, że celownik coś wskazuje */
export const reticle: { at?: () => Promise<LngLat>; near?: () => boolean } = {}

export type Choice = { label: string; kind?: 'main' | 'danger'; run: (typed: string) => void }
/** Okienko z pytaniem. input: podpis pola na liczbę, cancelled: ktoś zamknął je bez wyboru */
export type Question = { title: string; text?: string; input?: string; choices: Choice[]; cancel: string; cancelled?: () => void }
export const question = store<Question | undefined>(undefined)
export const ask = question.set
export const tell = (title: string, text?: string) => ask({ title, text, choices: [], cancel: 'OK' })
