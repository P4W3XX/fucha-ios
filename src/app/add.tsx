import { Button, DatePicker, Form, Host, HStack, Image, Label, Picker, Section, Text, TextField, Toggle, useNativeState, type TextFieldRef } from '@expo/ui/swift-ui'
import { accessibilityLabel, accessibilityValue, buttonStyle, keyboardType, lineLimit, listRowBackground, onSubmit, pickerStyle, scrollContentBackground, scrollDismissesKeyboard, submitLabel, tag, textInputAutocapitalization, tint } from '@expo/ui/swift-ui/modifiers'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Alert } from 'react-native'
import { useSettled } from '../form'
import { ICONS, itemsFrom, newId, parseAmount, parseItems, type Icon, type Task } from '../logic'
import { allowReminders } from '../notify'
import { reticle, update, useApp } from '../store'
import { C } from '../ui'

const NOBODY = '' // Picker potrzebuje wartości także dla „Ja”, „Nikt” i „Inicjały”
const KINDS = { plain: 'Zwykłe', list: 'Lista', goal: 'Postęp' }
type Kind = keyof typeof KINDS
type Line = { id: string; text: string; done?: boolean; focus?: boolean }
const nextHour = () => { const date = new Date(); date.setHours(date.getHours() + 2, 0, 0, 0); return date }

/** Nowe zadanie albo zmiana zadania `id`. */
export default function TaskForm() {
  const state = useApp()
  const { people } = state
  // Miejsce siedzi w adresie, bo ekran mapy chowa po nim celownik.
  const params = useLocalSearchParams<{ id?: string; doer?: string; place?: 'no'; name?: string }>()
  const [task] = useState(() => state.tasks.find((t) => t.id === params.id))
  const place = params.place !== 'no'
  const setPlace = (on: boolean) => router.setParams({ place: on ? undefined : 'no' })
  const placeChosen = useRef(!!task)
  const [title, setTitle] = useState(task?.title ?? '')
  const [text, setText] = useState(task?.text ?? params.name ?? '')
  const [kind, setKind] = useState<Kind>(task?.goal ? 'goal' : task?.items ? 'list' : 'plain')
  const [lines, setLines] = useState<Line[]>(() => [...(task?.items ?? []).map(({ id, text, done }) => ({ id, text, done })), { id: newId(), text: '', focus: !task?.items }])
  const [target, setTarget] = useState(task?.goal ? String(task.goal.target).replace('.', ',') : '')
  const [unit, setUnit] = useState(task?.goal?.unit ?? '')
  const [doer, setDoer] = useState(task?.doer ?? params.doer ?? NOBODY)
  const [fan, setFan] = useState(task?.fan ?? NOBODY)
  const [remind, setRemind] = useState(() => !!task?.remindAt && task.remindAt > Date.now())
  const [remindAt, setRemindAt] = useState(() => (remind ? new Date(task!.remindAt!) : nextHour()))
  const titleField = useNativeState(title), textField = useNativeState(text), targetField = useNativeState(target), unitField = useNativeState(unit)
  const [near, setNear] = useState(task?.near !== false)
  const [big, setBig] = useState(!!task?.big)
  const [icon, setIcon] = useState<Icon | typeof NOBODY>(task?.icon ?? NOBODY)
  const saving = useRef(false)
  // Nazwa dotknięta na mapie trafia do opisu i zmienia się z kolejnym dotknięciem, dopóki nie ma tam własnego tekstu.
  const named = useRef(params.name)
  const follow = useEffectEvent((name: string) => {
    if (!text || text === named.current) { textField.set(name); setText(name) }
    named.current = name
  })
  useEffect(() => { if (params.name) follow(params.name) }, [params.name])
  // Serduszka są tylko dla bliskich i nie dla osoby, która sama robi zadanie.
  const fans = people.filter((p) => p.relation !== 'friend' && p.id !== doer)
  const goal = parseAmount(target)
  const canNear = !doer && (place || (kind === 'list' && !!task?.shops?.length)) // cudzego zadania pilnuje ta osoba

  const choose = (next: Kind) => {
    setKind(next)
    if (!placeChosen.current) setPlace(next !== 'goal') // zbieranie zwykle nie ma miejsca, ale można je włączyć
  }

  const toggleReminder = async (on: boolean) => {
    setRemind(on)
    if (on && !(await allowReminders())) setRemind(false)
  }

  const toggleNear = async (on: boolean) => {
    setNear(on)
    if (on && !(await allowReminders(true))) setNear(false)
  }

  const close = () => (task ? router.replace({ pathname: '/task/[id]', params: { id: task.id } }) : router.back())

  const check = () => {
    if (remind && remindAt <= new Date()) return Alert.alert('Ta godzina już minęła', 'Wybierz późniejszą porę przypomnienia.')
    const lost = kind !== 'list' && (task?.items?.length || task?.shops?.length) ? 'Lista i sklepy z tego zadania znikną.'
      : kind !== 'goal' && task?.goal?.now ? 'Dotychczasowy postęp zniknie.' : undefined
    if (!lost) return save()
    Alert.alert('Zmienić rodzaj zadania?', lost, [{ text: 'Wróć', style: 'cancel' }, { text: 'Zmień', style: 'destructive', onPress: save }])
  }

  const save = async () => {
    if (saving.current) return
    saving.current = true
    const at = place ? await reticle.at!() : null
    const id = task?.id ?? newId()
    const next: Task = {
      id, title: title.trim(), text: text.trim(), at, doer: doer || null, fan: fan || null,
      ...(kind === 'list' && { items: itemsFrom(lines, task?.items), shops: task?.shops }),
      ...(kind === 'goal' && { goal: { now: task?.goal?.now ?? 0, target: goal!, unit: unit.trim() } }),
      ...(remind && { remindAt: remindAt.getTime() }),
      ...(!near && { near }),
      ...(big && { big }),
      ...(icon && { icon }),
    }
    update((state) => ({ ...state, tasks: task ? state.tasks.map((t) => (t.id === id ? next : t)) : [...state.tasks, next] }))
    router.replace({ pathname: '/task/[id]', params: { id } })
  }

  const submit = useSettled(check)

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Anuluj" onPress={close} />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button tintColor={C.pink} style={{ fontWeight: '600' }} accessibilityLabel={task ? 'Zapisz zadanie' : 'Dodaj zadanie'} disabled={!title.trim() || (kind === 'goal' && !goal)} onPress={submit}>{task ? 'Zapisz' : 'Dodaj'}</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Host style={{ flex: 1 }} colorScheme="dark" seedColor={C.pink}>
        <Form modifiers={[scrollContentBackground('hidden'), scrollDismissesKeyboard('interactively')]}>
          <Section modifiers={[listRowBackground(C.card)]}>
            <TextField text={titleField} placeholder="Tytuł, np. Kup kwiaty" maxLength={60} onTextChange={setTitle} modifiers={[submitLabel('done')]} />
            <TextField text={textField} placeholder="Opis" axis="vertical" maxLength={240} onTextChange={setText} modifiers={[lineLimit(4)]} />
          </Section>
          <Section modifiers={[listRowBackground(C.card)]} footer={kind === 'plain' ? undefined : (
            <Text>{kind === 'list' ? 'Enter dodaje kolejną rzecz. Możesz też wkleić gotową listę.' : goal ? 'Postęp dodasz potem w zadaniu jednym dotknięciem.' : 'Wpisz, ile trzeba uzbierać albo zrobić.'}</Text>
          )}>
            <Picker label="Rodzaj zadania" selection={kind} onSelectionChange={choose} modifiers={[pickerStyle('segmented')]}>
              {Object.entries(KINDS).map(([value, label]) => <Text key={value} modifiers={[tag(value)]}>{label}</Text>)}
            </Picker>
            {kind === 'list' && lines.map((line) => <LineField key={line.id} line={line} only={lines.length === 1} change={setLines} />)}
            {kind === 'goal' && <TextField text={targetField} placeholder="Ile? np. 500" maxLength={12} onTextChange={setTarget} modifiers={[keyboardType('decimal-pad')]} />}
            {kind === 'goal' && <TextField text={unitField} placeholder="Czego? np. zł, km, stron" maxLength={12} onTextChange={setUnit} modifiers={[textInputAutocapitalization('never'), submitLabel('done')]} />}
          </Section>
          <Section footer={<Text>Duży priorytet to różowa pinezka, a zwykły ciemna.</Text>} modifiers={[listRowBackground(C.card)]}>
            <Toggle label="Duży priorytet" isOn={big} onIsOnChange={setBig} modifiers={[tint(C.pink)]} />
            <Picker label="Obrazek" selection={icon} onSelectionChange={setIcon} modifiers={[pickerStyle('menu'), accessibilityValue(icon ? ICONS[icon] : 'Inicjały')]}>
              {[<Text key={NOBODY} modifiers={[tag(NOBODY)]}>Inicjały</Text>, ...(Object.keys(ICONS) as Icon[]).map((name) => <Label key={name} title={ICONS[name]} systemImage={name} modifiers={[tag(name)]} />)]}
            </Picker>
          </Section>
          <Section footer={place ? <Text>Przesuń mapę albo dotknij na niej nazwy, żeby ustawić celownik na miejscu.</Text> : undefined} modifiers={[listRowBackground(C.card)]}>
            <Toggle label="Miejsce na mapie" isOn={place} onIsOnChange={(on) => { placeChosen.current = true; setPlace(on) }} modifiers={[tint(C.pink)]} />
            {canNear && <Toggle label="Przypomnij, gdy będę blisko" isOn={near} onIsOnChange={toggleNear} modifiers={[tint(C.pink)]} />}
          </Section>
          <Section modifiers={[listRowBackground(C.card)]}>
            <Toggle label="Przypomnij o godzinie" isOn={remind} onIsOnChange={toggleReminder} modifiers={[tint(C.pink)]} />
            {remind && <DatePicker title="Kiedy?" displayedComponents={['date', 'hourAndMinute']} selection={remindAt} range={{ start: new Date() }} onDateChange={setRemindAt} />}
          </Section>
          <Section modifiers={[listRowBackground(C.card)]}>
            <Picker label="Kto robi?" selection={doer} onSelectionChange={(id) => { setDoer(id); if (id === fan) setFan(NOBODY) }} modifiers={[pickerStyle('menu')]}>
              {[{ id: NOBODY, name: 'Ja' }, ...people].map((p) => <Text key={p.id} modifiers={[tag(p.id)]}>{p.name}</Text>)}
            </Picker>
            <Picker label="Kto to doceni?" selection={fan} onSelectionChange={setFan} modifiers={[pickerStyle('menu')]}>
              {[{ id: NOBODY, name: 'Nikt' }, ...fans].map((p) => <Text key={p.id} modifiers={[tag(p.id)]}>{p.name}</Text>)}
            </Picker>
          </Section>
        </Form>
      </Host>
    </>
  )
}

/** Jedna rzecz na liście. Enter otwiera pod nią następną, tak jak w Przypomnieniach. */
function LineField({ line, only, change }: { line: Line; only: boolean; change: (next: (lines: Line[]) => Line[]) => void }) {
  const field = useRef<TextFieldRef>(null)
  const text = useNativeState(line.text)
  const split = (value: string) => {
    const [first, ...more] = parseItems(value)
    field.current?.setText(first?.text ?? '')
    if (!first) { field.current?.blur(); return } // Enter w pustym wierszu kończy listę
    change((lines) => lines.flatMap((l) => (l.id === line.id ? [{ ...l, text: first.text }, ...more, { id: newId(), text: '', focus: true }] : [l])))
  }
  // Enter na ekranie i wklejona lista dają nową linię, a Enter na fizycznej klawiaturze samo onSubmit.
  // onSubmit czyta pole, bo przy szybkim pisaniu line.text jest jeszcze sprzed ostatnich liter.
  const type = (value: string) => (value.includes('\n') ? split(value) : change((lines) => lines.map((l) => (l.id === line.id ? { ...l, text: value } : l))))
  return (
    <HStack spacing={12}>
      <Image systemName={line.done ? 'checkmark.circle.fill' : 'circle'} size={22} color={line.done ? C.pink : C.dim} />
      {/* eslint-disable-next-line react-hooks/refs -- split rusza dopiero po Enterze, nie przy rysowaniu */}
      <TextField ref={field} text={text} autoFocus={line.focus} placeholder="Dodaj rzecz, np. Mleko" axis="vertical" maxLength={2000} onTextChange={type} modifiers={[lineLimit(4), onSubmit(() => split(text.get()))]} />
      {!only && (
        <Button onPress={() => change((lines) => lines.filter((l) => l.id !== line.id))} modifiers={[buttonStyle('borderless'), accessibilityLabel(`Usuń z listy: ${line.text || 'pusty wiersz'}`)]}>
          <Image systemName="xmark.circle.fill" size={20} color={C.dim} />
        </Button>
      )}
    </HStack>
  )
}
