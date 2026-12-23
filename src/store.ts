import 'expo-sqlite/localStorage/install'
import { useSyncExternalStore } from 'react'
import { completeTask, profileOf, restore, type LngLat, type Profile, type State, type Task } from './logic'

// shortcut: dane tylko na tym telefonie, serwer i konta gdy zadania mają docierać do znajomych
// „fucha” to stara nazwa apki. Klucz zostaje, bo inaczej przepadłyby zapisane zadania i znajomi.
function load(): State {
  const saved = localStorage.getItem('fucha')
  try {
    if (saved) return restore(JSON.parse(saved))
  } catch {
    localStorage.setItem('fucha-uszkodzone', saved!) // następny zapis nadpisze „fucha”, a stąd dane da się jeszcze odzyskać
  }
  return { people: [], tasks: [] }
}

function store<T>(value: T) {
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
  return {
    get: () => value,
    set: (next: T) => { value = next; listeners.forEach((listener) => listener()) },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}

const app = store(load())
export const useApp = app.use
export const update = (change: (state: State) => State) => {
  app.set(change(app.get()))
  localStorage.setItem('fucha', JSON.stringify(app.get()))
}

export const saveProfile = (change: Partial<Profile>) => update((state) => ({ ...state, profile: { ...profileOf(state), ...change } }))

/** Ostatnio wykonane zadanie, dla napisu na ekranie. */
export const done = store<{ title: string; name?: string } | undefined>(undefined)
export const finish = (task: Task) => {
  update((state) => completeTask(state, task))
  done.set({ title: task.title, name: app.get().people.find((p) => p.id === task.fan)?.name })
}

/** Miejsce pod celownikiem. Podstawia je ekran mapy, a czyta formularz zadania. */
export const reticle: { at?: () => Promise<LngLat> } = {}
