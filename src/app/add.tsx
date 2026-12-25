import { router, useLocalSearchParams, usePreventRemove } from 'expo-router'
import { useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { reminderText, type Alerts } from '../alerts'
import { cloud } from '../cloud'
import { lang, tr } from '../lang'
import { ICONS, itemsFrom, mergeEdit, newId, parseAmount, parseItems, type Icon, type Task } from '../logic'
import { Reminders } from '../Reminders'
import { alerts, ask, reticle, saveAlert, tell, update, useApp } from '../store'
import { C, F, Field, ItemField, Page, s, Section, Select, SheetButtons, Symbol, taskBadge, Toggle, Txt, useSettled } from '../ui'

const NOBODY = '' as const // lista potrzebuje wartości także dla „Ja”, „Nikt” i „Inicjały”
const KINDS = { plain: [tr('Zwykłe'), 'checkmark'], list: [tr('Lista'), 'checklist'], goal: [tr('Postęp'), 'chart.line.uptrend.xyaxis'] } as const
type Kind = keyof typeof KINDS
type Line = { id: string; key: string; text: string; done?: boolean; focus?: boolean } // `key` to pole na ekranie, a `id` rzecz, która w nim jest

/** Nowe zadanie albo zmiana zadania `id`. */
export default function TaskForm() {
  const state = useApp()
  const people = state.people.filter((p) => !p.status) // zaproszenie musi być najpierw przyjęte
  // Miejsce siedzi w adresie, bo mapa chowa po nim celownik. „yes” ustawia mapa, gdy ktoś wybierze na niej miejsce.
  const params = useLocalSearchParams<{ id?: string; doer?: string; place?: 'yes' | 'no'; name?: string }>()
  const [task] = useState(() => state.tasks.find((t) => t.id === params.id))
  const place = params.place !== 'no'
  const setPlace = (on: boolean) => router.setParams({ place: on ? undefined : 'no' })
  const [placeChosen, setPlaceChosen] = useState(!!task)
  const [title, setTitle] = useState(task?.title ?? '')
  // Nazwa dotknięta na mapie trafia do opisu i zmienia się z kolejnym dotknięciem, dopóki nie ma tam własnego tekstu.
  const name = (params.name ?? '').slice(0, 240)
  const [typed, setTyped] = useState(task?.text || undefined)
  const text = typed ?? name
  const [kind, setKind] = useState<Kind>(task?.goal ? 'goal' : task?.items ? 'list' : 'plain')
  const [lines, setLines] = useState<Line[]>(() => [...(task?.items ?? []).map(({ id, text, done }) => ({ id, key: id, text, done })), { id: newId(), key: newId(), text: '', focus: !task?.items }])
  const [target, setTarget] = useState(task?.goal ? String(task.goal.target).replace('.', lang === 'pl' ? ',' : '.') : '')
  const [unit, setUnit] = useState(task?.goal?.unit ?? '')
  // Zadanie robi osoba albo cała grupa, więc `doer` to id jednej z nich. Z grupy nie da się go wyjąć, bo zniknęłoby reszcie.
  const groups = (state.groups ?? []).filter((g) => !g.by && (!task?.group || g.id === task.group.id))
  const [doer, setDoer] = useState(task?.group?.id ?? task?.doer ?? [...people, ...groups].find((x) => x.id === params.doer)?.id ?? NOBODY)
  const group = task?.group ?? groups.find((g) => g.id === doer)
  const [fan, setFan] = useState(task?.fan ?? NOBODY)
  const [big, setBig] = useState(!!task?.big)
  const [icon, setIcon] = useState<Icon | typeof NOBODY>(task?.icon ?? NOBODY)
  const [alert, setAlert] = useState<Alerts[string]>(() => (task && alerts.get()[task.id]) ?? {})
  // Serduszka są tylko dla bliskich i nie dla osoby, która sama robi zadanie.
  const fans = people.filter((p) => p.relation !== 'friend' && p.id !== doer)
  const goal = parseAmount(target)

  const choose = (next: Kind) => {
    setKind(next)
    if (!placeChosen && params.place !== 'yes') setPlace(next !== 'goal' && !!reticle.near?.()) // zbieranie zwykle nie ma miejsca, ale można je włączyć
  }

  const [leaving, setLeaving] = useState(false)
  const written = title.trim() !== (task?.title ?? '') || (typed ?? '') !== (task?.text ?? '') || lines.some(({ text }) => text.trim() && !task?.items?.some((i) => i.text === text))
  const release = usePreventRemove(written && !leaving, ({ repeat }) => {
    Keyboard.dismiss()
    ask({ title: task ? tr('Porzucić zmiany?') : tr('Porzucić zadanie?'), text: tr('To, co jest wpisane, zniknie.'), cancel: tr('Wróć'), choices: [{ label: tr('Porzuć'), kind: 'danger', run: () => { setLeaving(true); repeat() } }] })
  })
  const close = () => (task ? router.replace({ pathname: '/task/[id]', params: { id: task.id } }) : router.back())

  const check = () => {
    if (place && !task?.at && params.place !== 'yes' && reticle.near?.() === false) return tell(tr('Przybliż mapę'), tr('Ustaw celownik na miejscu zadania albo wyłącz „Miejsce na mapie”.'))
    if (alert.at && !reminderText(alert.at) && alert.at !== (task && alerts.get()[task.id]?.at)) return tell(tr('Ta godzina już minęła'), tr('Wybierz późniejszą porę przypomnienia.'))
    const lost = kind !== 'list' && (task?.items?.length || task?.shops?.length) ? tr('Lista i sklepy z tego zadania znikną.')
      : kind !== 'goal' && task?.goal?.now ? tr('Dotychczasowy postęp zniknie.') : undefined
    if (!lost) return save()
    ask({ title: tr('Zmienić rodzaj zadania?'), text: lost, cancel: tr('Wróć'), choices: [{ label: tr('Zmień'), kind: 'danger', run: save }] })
  }
  const save = async () => {
    if (leaving) return
    setLeaving(true)
    const id = task?.id ?? newId()
    const spot = place ? (await reticle.at?.()) ?? task?.at ?? null : null
    const next: Task = {
      id, title: title.trim(), text: text.trim(), at: spot && task?.at?.every((x, n) => Math.abs(x - spot[n]) < 1e-5) ? task.at : spot, // celownik oddaje to samo miejsce z drobną różnicą
      doer: group ? null : doer || null, fan: group ? null : fan || null, ...(group && { group: { id: group.id, name: group.name } }),
      ...(kind === 'list' && { items: itemsFrom(lines, task?.items), shops: task?.shops }),
      ...(kind === 'goal' && { goal: { now: task?.goal?.now ?? 0, target: goal!, unit: unit.trim() } }),
      ...(big && { big }),
      ...(icon && { icon }),
    }
    update((state) => ({ ...state, tasks: task ? state.tasks.map((t) => (t.id === id ? mergeEdit(task, next, t) : t)) : [...state.tasks, next] }))
    saveAlert(id, alert)
    release()
    router.replace({ pathname: '/task/[id]', params: { id } })
  }
  const submit = useSettled(check)

  return (
    <>
      <SheetButtons title={task ? tr('Edytuj zadanie') : tr('Nowe zadanie')} save={task ? tr('Zapisz') : tr('Dodaj')} disabled={!title.trim() || (kind === 'goal' && !goal)} onSave={submit} onClose={close} />
      <Page>
        <Section>
          <Field label={tr('Tytuł, np. Kup kwiaty')} defaultValue={title} maxLength={60} autoCorrect autoCapitalize="sentences" onChangeText={setTitle} />
          <Field label={tr('Opis')} multiline value={text} maxLength={240} autoCorrect autoCapitalize="sentences" onChangeText={setTyped} style={d.about} />
        </Section>
        <Section footer={kind === 'plain' ? tr('Jedna rzecz do zrobienia.') : kind === 'list' ? tr('Enter dodaje kolejną rzecz. Możesz też wkleić gotową listę.') : goal ? tr('Postęp dodasz potem w zadaniu jednym dotknięciem.') : tr('Wpisz, ile trzeba uzbierać albo zrobić.')}>
          <View accessibilityRole="radiogroup" accessibilityLabel={tr('Rodzaj zadania')} style={s.segments}>
            {(Object.keys(KINDS) as Kind[]).map((value) => {
              const [label, sign] = KINDS[value], on = kind === value
              return (
                <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => choose(value)} style={[s.segment, on && s.segmentOn]}>
                  <Symbol name={sign} size={18} color={on ? C.onPink : C.soft} />
                  <Txt numberOfLines={1} style={[s.bold, s.segmentText, on && { color: C.onPink }]}>{label}</Txt>
                </Pressable>
              )
            })}
          </View>
          {kind === 'list' && lines.map((line) => <LineField key={line.key} line={line} only={lines.length === 1} change={setLines} />)}
          {kind === 'goal' && <Field label={tr('Ile? np. 500')} keyboardType="decimal-pad" value={target} maxLength={12} onChangeText={setTarget} />}
          {kind === 'goal' && <Field label={tr('Czego? np. zł, km, stron')} autoCapitalize="none" defaultValue={unit} maxLength={12} onChangeText={setUnit} />}
        </Section>
        <Section footer={tr('Duży priorytet to różowa pinezka, a zwykły ciemna.')}>
          <Toggle label={tr('Duży priorytet')} on={big} onChange={setBig} />
          <View style={d.icons}>
            <View aria-hidden style={d.iconsHead}><Txt>{tr('Obrazek')}</Txt><Txt style={{ color: C.dim }}>{icon ? ICONS[icon] : tr('Inicjały')}</Txt></View>
            <View accessibilityRole="radiogroup" accessibilityLabel={tr('Obrazek')} style={d.grid}>
              {[NOBODY, ...(Object.keys(ICONS) as Icon[])].map((value) => {
                const on = icon === value
                return (
                  <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={value ? ICONS[value] : tr('Inicjały')} onPress={() => setIcon(value)} style={d.cell}>
                    <View style={[d.icon, on && s.segmentOn]}>
                      {value ? <Symbol name={value} size={24} color={on ? C.onPink : C.soft} /> : <Txt allowFontScaling={false} style={[d.initials, on && { color: C.onPink }]}>{taskBadge({ doer: doer || null, fan: fan || null, group }, state, false).text}</Txt>}
                    </View>
                  </Pressable>
                )
              })}
            </View>
          </View>
        </Section>
        <Section footer={place ? tr('{0}Przesuń mapę albo dotknij na niej miejsca, żeby je zmienić.', name && tr('Wybrane: {0}. ', name)) : tr('Przesuń mapę albo dotknij na niej miejsca, a włączy się samo.')}>
          <Toggle label={tr('Miejsce na mapie')} on={place} onChange={(on) => { setPlaceChosen(true); setPlace(on) }} />
          <Reminders value={alert} place={(!doer || !!group) && (place || (kind === 'list' && !!task?.shops?.length))} onChange={(change) => setAlert((now) => ({ ...now, ...change }))} />
        </Section>
        <Section footer={group ? tr('Zadanie zobaczy cała grupa. Każdy może je zmienić i zrobić.') : people.find((p) => p.id === doer)?.user ? tr('Zadanie od razu pojawi się u tej osoby.') : doer && cloud ? tr('Po dodaniu wyślesz tej osobie link do zadania.') : undefined}>
          <Select label={tr('Kto robi?')} value={doer} options={task?.group ? [[task.group.id, tr('Grupa: {0}', task.group.name)]] : [[NOBODY, tr('Ja')], ...groups.map((g) => [g.id, tr('Grupa: {0}', g.name)] as const), ...people.map((p) => [p.id, p.name] as const)]} onChange={(id) => { setDoer(id); if (id === fan) setFan(NOBODY) }} />
          {!group && <Select label={tr('Kto to doceni?')} value={fan} options={[[NOBODY, tr('Nikt')], ...fans.map((p) => [p.id, p.name] as const)]} onChange={setFan} />}
        </Section>
      </Page>
    </>
  )
}

/** Jedna rzecz na liście. Po Enterze wchodzi nad pole, a pole z kursorem czeka na następną. */
function LineField({ line, only, change }: { line: Line; only: boolean; change: (next: (lines: Line[]) => Line[]) => void }) {
  const enter = (value: string) => {
    const [first, ...more] = parseItems(value)
    if (!first) return Keyboard.dismiss() // Enter w pustym wierszu kończy listę
    change((lines) => lines.flatMap((l) => (l.key === line.key ? [{ ...l, key: newId(), text: first.text, focus: false }, ...more.map((m) => ({ ...m, key: m.id })), { id: newId(), key: l.key, text: '' }] : [l])))
  }
  return (
    <View style={s.row}>
      <Symbol name={line.done ? 'checkmark.circle.fill' : 'circle'} size={24} color={line.done ? C.pink : C.dim} />
      <ItemField label={tr('Rzecz na liście')} value={line.text} autoFocus={line.focus} placeholder={tr('Dodaj rzecz, np. Mleko')} maxLength={2000} style={d.line} onEnter={enter}
        onChangeText={(text) => change((lines) => lines.map((l) => (l.key === line.key ? { ...l, text } : l)))} />
      {!only && <Pressable accessibilityRole="button" accessibilityLabel={tr('Usuń z listy: {0}', line.text || tr('pusty wiersz'))} hitSlop={12} onPress={() => change((lines) => lines.filter((l) => l.key !== line.key))}><Symbol name="xmark.circle.fill" size={22} color={C.dim} /></Pressable>}
    </View>
  )
}

const d = StyleSheet.create({
  about: { maxHeight: 128, lineHeight: 23, paddingTop: 15, paddingBottom: 14 },
  icons: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  iconsHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -3 },
  cell: { width: '14.28%', aspectRatio: 1, padding: 3 },
  icon: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,.1)' },
  initials: { fontFamily: F.head, fontSize: 24, lineHeight: 28 },
  line: { flex: 1, paddingTop: 0, paddingBottom: 0, marginVertical: 8 },
})
