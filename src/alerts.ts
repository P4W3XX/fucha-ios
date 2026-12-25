import { locale, tr } from './lang.ts'
import { km, missing, type LngLat, type State, type Task } from './logic.ts'
import type { News } from './sync.ts'

/** Przypomnienia do zadań, po ich id. Zostają na telefonie, bo to samo zadanie może mieć kilka osób, a każda chce o nim pamiętać o innej porze. at: czas w ms, near: false = bez przypominania przy miejscu */
export type Alerts = Record<string, { at?: number; near?: false }>

/** Wersja 1.0 trzymała przypomnienia w zadaniach. Zwraca je osobno albo nic, gdy ich tam nie ma. */
export function splitAlerts(state: State): { state: State; alerts: Alerts } | undefined {
  const alerts: Alerts = {}
  const tasks = state.tasks.map(({ remindAt, near, ...task }: Task & { remindAt?: number; near?: false }): Task => {
    if (remindAt || near === false) alerts[task.id] = { ...(remindAt && { at: remindAt }), ...(near === false && { near }) }
    return task
  })
  return Object.keys(alerts).length ? { state: { ...state, tasks }, alerts } : undefined
}

/** Czego brakuje i kto to doceni, do treści powiadomienia. */
const about = (state: State, task: Task) => {
  const name = (id: string | null) => state.people.find((p) => p.id === id)?.name
  const doer = name(task.doer), fan = name(task.fan)
  return [doer && tr('Robi: {0}', doer), missing(task)?.text, fan && tr('{0} to doceni', fan)].filter(Boolean).join(' · ')
}

export type Reminder = { id: string; title: string; body: string; at: number }
/** Przyszłe przypomnienia od najbliższego. iPhone trzyma najwyżej 64, z czego 20 zostaje dla miejsc. */
export const reminders = (state: State, alerts: Alerts, now: number): Reminder[] => state.tasks
  .flatMap((task) => {
    const at = alerts[task.id]?.at
    return at && at > now ? [{ id: task.id, title: task.title, body: about(state, task) || tr('Czas na to zadanie.'), at }] : []
  })
  .sort((a, b) => a.at - b.at).slice(0, 44)

export type Nearby = { id: string; title: string; body: string; at: LngLat }
/** Miejsca moich zadań i sklepy, w których jest jeszcze coś do kupienia. iPhone pilnuje najwyżej 20, więc od najbliższych. */
export const nearby = (state: State, alerts: Alerts): Nearby[] => state.tasks
  .flatMap((task) => {
    if (task.doer || alerts[task.id]?.near === false) return []
    const shops = (task.shops ?? []).flatMap((shop) => {
      const left = task.items?.filter((i) => i.shop === shop.id && !i.done) ?? []
      return left.length ? [{ id: `${task.id}#${shop.id}`, title: tr('Blisko: {0}', shop.name), body: `${task.title}: ${left.map((i) => i.text).join(', ')}`, at: shop.at }] : []
    })
    return [...(task.at ? [{ id: `${task.id}#`, title: tr('Blisko: {0}', task.title), body: about(state, task) || tr('Miejsce tego zadania jest tuż obok.'), at: task.at }] : []), ...shops]
  })
  .sort((a, b) => (state.me ? km(state.me, a.at) - km(state.me, b.at) : 0)).slice(0, 20)

export const reminderText = (at: number | undefined, now = Date.now()) => (at && at > now
  ? new Date(at).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : undefined)

export type Call = { id: string; title: string; body: string }
const SAID = { done: 'Zadanie wykonane', refused: 'Zadanie odrzucone' } as const
/** O czym telefon daje znać, gdy apka jest zamknięta: nowe zadania, zrobione i odrzucone oraz zaproszenia. */
export const calls = (state: State, news: News[]): Call[] => [
  ...state.tasks.filter((t) => t.fresh).map((t) => {
    const from = state.people.find((p) => p.id === t.from)?.name
    return { id: `${t.id}#nowe`, title: t.group ? tr('Nowe zadanie w grupie {0}', t.group.name) : from ? tr('{0} zleca Ci zadanie', from) : tr('Nowe zadanie'), body: t.title }
  }),
  ...news.flatMap(({ id, kind, who, title }) => (kind === 'new' ? [] : [{ id: `${id}#${kind}`, title: tr(SAID[kind]), body: `${who}: ${title}` }])),
  ...state.people.filter((p) => p.status === 'received').map((p) => ({ id: `${p.id}#osoba`, title: tr('Nowe zaproszenie'), body: tr('{0} chce dodać Cię do znajomych', p.name) })),
  ...(state.groups ?? []).filter((g) => g.by).map((g) => ({ id: `${g.id}#grupa`, title: tr('Nowe zaproszenie'), body: tr('{0} zaprasza Cię do grupy {1}', g.by!, g.name) })),
]
/** Z kilku pobrań naraz liczy się ostatnie, a wcześniejsze kończą się dopiero razem z nim. Inaczej iPhone uśpiłby obudzoną w tle apkę, zanim to ostatnie da znać o nowościach. */
export function latest(job: (stale: () => boolean) => Promise<void>) {
  let round = 0, newest: Promise<void> | undefined
  const start = async () => {
    const mine = ++round, stale = () => mine !== round
    try { await job(stale) } finally { if (stale()) await newest }
  }
  return () => newest = start()
}
/** Zadanie, o którym jest powiadomienie. */
export const taskOf = (state: State, notification: string) => state.tasks.find((t) => t.id === notification.split('#')[0])
