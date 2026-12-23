export type LngLat = [number, number]
export type Relation = 'partner' | 'family' | 'friend'
export type Person = { id: string; name: string; relation: Relation; hearts: number }
/** shop: id sklepu z `Task.shops`, brak = wszystko jedno gdzie */
export type Item = { id: string; text: string; done: boolean; shop?: string }
export type Shop = { id: string; name: string; at: LngLat }
/** Cel do uzbierania, np. 320 z 500 zł. unit może być puste. */
export type Goal = { now: number; target: number; unit: string }
/** at: null = bez miejsca, doer: null = ja, fan: kto to doceni, items: lista do odhaczania (brak = zadanie bez listy), remindAt: czas przypomnienia w ms, near: false = bez przypominania w pobliżu, big: duży priorytet, icon: brak = inicjały */
export type Task = { id: string; title: string; text: string; at: LngLat | null; doer: string | null; fan: string | null; items?: Item[]; shops?: Shop[]; goal?: Goal; remindAt?: number; near?: false; big?: true; icon?: Icon }
/** Obrazki na pinezkę zadania: nazwa symbolu iPhone'a i podpis w formularzu. */
export const ICONS = {
  'camera.macro': 'Kwiaty', 'cart.fill': 'Zakupy', 'shippingbox.fill': 'Paczka', 'gift.fill': 'Prezent', 'fork.knife': 'Jedzenie', 'house.fill': 'Dom',
  'wrench.and.screwdriver.fill': 'Naprawa', 'car.fill': 'Auto', 'pills.fill': 'Apteka', 'pawprint.fill': 'Zwierzak', 'banknote.fill': 'Pieniądze', 'phone.fill': 'Telefon',
} as const
export type Icon = keyof typeof ICONS
/** nick bez małpy, emoji: '' = inicjały */
export type Profile = { nick: string; first: string; last: string; emoji: string }
/** me: brak = nie wiadomo, gdzie jest telefon; profile: brak, dopóki nikt go nie wypełnił; started: brak = ekran powitalny; alertsShown: okienko o powiadomieniach już było */
export type State = { me?: LngLat; people: Person[]; tasks: Task[]; profile?: Profile; started?: true; alertsShown?: true }

/** Zapisany stan. Rzuca błąd, gdy jest uszkodzony, a dawne logowanie traktuje jak obejrzane powitanie. */
export function restore({ login, ...saved }: State & { login?: string }): State {
  if (!Array.isArray(saved.people) || !Array.isArray(saved.tasks)) throw new Error('Uszkodzony zapis')
  return login ? { ...saved, started: true } : saved
}

export const RELATIONS: Record<Relation, string> = { partner: 'Druga połówka', family: 'Rodzina', friend: 'Znajomi' }

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase()

export const profileOf = (state: State): Profile => ({ nick: '', first: '', last: '', emoji: '', ...state.profile })
export const fullName = ({ first, last }: Profile) => `${first.trim()} ${last.trim()}`.trim()
/** Inicjał imienia i nazwiska, także przy dwóch imionach. Bez danych „JA”. */
export const myInitials = ({ first, last }: Profile) => (initials(first).slice(0, 1) + initials(last).slice(0, 1)) || 'JA'
/** „@Paweł X” → „pawelx” */
export const cleanNick = (text: string) => text.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[^a-z0-9._]/g, '').slice(0, 20)

/** „Mleko, jajka” albo lista wklejona z wiadomości. Przecinek dzieli tylko przed spacją, żeby „1,5 l mleka” zostało całe. */
export const parseItems = (text: string): Item[] => text.split(/\n|[,;](?=\s|$)/)
  .map((line) => line.replace(/^\s*[-–•*]\s+/, '').trim()).filter(Boolean)
  .map((line) => ({ id: newId(), text: line, done: false }))

export const count = (items: Item[]) => `${items.filter((i) => i.done).length}/${items.length}`
export const progress = ({ items, goal }: Task) => (goal ? `${amount(goal.now)} z ${amount(goal.target, goal.unit)}` : items?.length ? `Lista ${count(items)}` : undefined)

export const amount = (value: number, unit = '') => `${value.toLocaleString('pl-PL')} ${unit}`.trim()
/** „1 500” i „12,50” na liczbę większą od zera, a wszystko inne na undefined. */
export function parseAmount(text: string) {
  const plain = text.replace(/\s/g, '')
  return /^\d{1,9}([.,]\d{1,2})?$/.test(plain) ? Number(plain.replace(',', '.')) || undefined : undefined
}
/** Okrągłe kwoty do szybkiego dodawania: 500 daje 10 i 50, a 8 samo 1. */
export function steps(target: number) {
  const round = (value: number) => {
    const power = 10 ** Math.floor(Math.log10(value))
    return [5, 2, 1].find((n) => n * power <= value)! * power
  }
  return [...new Set([target / 50, target / 10].map((value) => round(Math.max(1, value))))].filter((step) => step <= target)
}
/** Ujemne `by` odejmuje, ale nie poniżej zera. Zaokrągla do groszy, bo 0,1 + 0,2 to nie 0,3. */
export const addProgress = (state: State, taskId: string, by: number): State => ({
  ...state,
  tasks: state.tasks.map((t) => (t.id === taskId && t.goal ? { ...t, goal: { ...t.goal, now: Math.max(0, Math.round((t.goal.now + by) * 100) / 100) } } : t)),
})

/** Czego brakuje do końca zadania, albo undefined. */
export function missing({ items, goal }: Task) {
  if (goal && goal.now < goal.target) return { title: 'Cel jeszcze nieosiągnięty', text: `Brakuje: ${amount(Math.round((goal.target - goal.now) * 100) / 100, goal.unit)}` }
  const left = items?.filter((i) => !i.done) ?? []
  if (left.length) return { title: 'Nie wszystko odhaczone', text: `Zostało: ${left.map((i) => i.text).join(', ')}` }
}

export function editItems(state: State, taskId: string, change: (items: Item[]) => Item[]): State {
  return { ...state, tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, items: change(t.items ?? []) } : t)) }
}

/** Wiersze z formularza na listę. Poprawiona rzecz zostaje odhaczona i w swoim sklepie. */
export const itemsFrom = (lines: { id: string; text: string }[], old: Item[] = []): Item[] => lines.flatMap((line) => {
  const before = old.find((i) => i.id === line.id)
  return parseItems(line.text).map((item, n) => (before && n === 0 ? { ...before, text: item.text } : item))
})

/** Czego brakuje i kto to doceni, do treści powiadomienia. */
const about = (state: State, task: Task) => {
  const name = (id: string | null) => state.people.find((p) => p.id === id)?.name
  const doer = name(task.doer), fan = name(task.fan)
  return [doer && `Robi ${doer}`, missing(task)?.text, fan && `${fan} to doceni`].filter(Boolean).join(' · ')
}

const mapLink = ([lng, lat]: LngLat) => `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(5)},${lng.toFixed(5)}` // otwiera się na każdym telefonie
/** Zadanie jako zwykła wiadomość, dla kogoś bez tej apki. */
export function taskMessage(state: State, task: Task) {
  const fan = state.people.find((p) => p.id === task.fan)
  const left = task.items?.filter((i) => !i.done) ?? []
  const list = (shop?: string) => left.filter((i) => i.shop === shop).map((i) => `• ${i.text}`)
  return [
    [task.title, task.text, task.goal && missing(task)?.text, ...list(), task.at && `Miejsce: ${mapLink(task.at)}`],
    ...(task.shops ?? []).map((shop) => (list(shop.id).length ? [`${shop.name}: ${mapLink(shop.at)}`, ...list(shop.id)] : [])),
    [fan && `${fan.name} to doceni ❤️`],
  ].map((part) => part.filter(Boolean).join('\n')).filter(Boolean).join('\n\n')
}

export type Reminder = { id: string; title: string; body: string; at: number }
/** Przyszłe przypomnienia od najbliższego. iPhone trzyma najwyżej 64, z czego 20 zostaje dla miejsc. */
export const reminders = (state: State, now: number): Reminder[] => state.tasks
  .flatMap((task) => {
    if (!task.remindAt || task.remindAt <= now) return []
    return [{ id: task.id, title: task.title, body: about(state, task) || 'Czas na to zadanie.', at: task.remindAt }]
  })
  .sort((a, b) => a.at - b.at).slice(0, 44)

export type Nearby = { id: string; title: string; body: string; at: LngLat }
/** Miejsca moich zadań i sklepy, w których jest jeszcze coś do kupienia. iPhone pilnuje najwyżej 20, więc od najbliższych. */
export const nearby = (state: State): Nearby[] => state.tasks
  .flatMap((task) => {
    if (task.doer || task.near === false) return []
    const shops = (task.shops ?? []).flatMap((shop) => {
      const left = task.items?.filter((i) => i.shop === shop.id && !i.done) ?? []
      return left.length ? [{ id: `${task.id}#${shop.id}`, title: `Blisko: ${shop.name}`, body: `${task.title}: ${left.map((i) => i.text).join(', ')}`, at: shop.at }] : []
    })
    return [...(task.at ? [{ id: `${task.id}#`, title: `Blisko: ${task.title}`, body: about(state, task) || 'Miejsce tego zadania jest tuż obok.', at: task.at }] : []), ...shops]
  })
  .sort((a, b) => (state.me ? km(state.me, a.at) - km(state.me, b.at) : 0)).slice(0, 20)
/** Zadanie, o którym jest powiadomienie. */
export const taskOf = (state: State, notification: string) => state.tasks.find((t) => t.id === notification.split('#')[0])
export const reminderText = ({ remindAt }: Task, now = Date.now()) => (remindAt && remindAt > now
  ? new Date(remindAt).toLocaleString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : undefined)

/** Dodaje albo zmienia sklep i przypina do niego dokładnie te rzeczy. */
export function saveShop(state: State, taskId: string, shop: Shop, itemIds: string[]): State {
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id !== taskId ? t : {
      ...t,
      shops: t.shops?.some((s) => s.id === shop.id) ? t.shops.map((s) => (s.id === shop.id ? shop : s)) : [...(t.shops ?? []), shop],
      items: t.items?.map((i) => (itemIds.includes(i.id) ? { ...i, shop: shop.id } : i.shop === shop.id ? { ...i, shop: undefined } : i)),
    })),
  }
}

/** Rzeczy z usuniętego sklepu zostają na liście. */
export function removeShop(state: State, taskId: string, id: string): State {
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id !== taskId ? t : {
      ...t, shops: t.shops?.filter((s) => s.id !== id), items: t.items?.map((i) => (i.shop === id ? { ...i, shop: undefined } : i)),
    })),
  }
}

/** Środek i zbliżenie mapy, przy których wszystkie punkty mieszczą się w oknie tej wielkości. */
export function fit(points: LngLat[], width: number, height: number): { center: LngLat; zoom: number } {
  const lngs = points.map((p) => p[0]), lats = points.map((p) => p[1])
  const [west, east, south, north] = [Math.min(...lngs), Math.max(...lngs), Math.min(...lats), Math.max(...lats)]
  const lat = (south + north) / 2
  const world = Math.min((width * 360) / (east - west), (height * 360 * Math.cos((lat * Math.PI) / 180)) / (north - south))
  return { center: [(west + east) / 2, lat], zoom: Math.min(15, Math.log2(world / 512)) } // świat ma 512 px przy zbliżeniu 0
}

export function completeTask(state: State, task: Task): State {
  return {
    ...state,
    tasks: state.tasks.filter((t) => t.id !== task.id),
    people: state.people.map((p) => (p.id === task.fan ? { ...p, hearts: p.hearts + 1 } : p)),
  }
}

/** Zadania zlecone tej osobie znikają, a zadania dla niej zostają bez serduszka. */
export function removePerson(state: State, id: string): State {
  return {
    ...state,
    people: state.people.filter((p) => p.id !== id),
    tasks: state.tasks.filter((t) => t.doer !== id).map((t) => (t.fan === id ? { ...t, fan: null } : t)),
  }
}

function km([lng1, lat1]: LngLat, [lng2, lat2]: LngLat) {
  const rad = Math.PI / 180
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}
/** Bez znanej lokalizacji nie ma odległości. */
export function distance(from: LngLat | undefined, to: LngLat) {
  if (!from) return undefined
  const far = km(from, to)
  if (far < 0.995) return `${Math.round(far * 100) * 10} m`
  return `${far < 10 ? far.toFixed(1).replace('.', ',') : Math.round(far)} km`
}
