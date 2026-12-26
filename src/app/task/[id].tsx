import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cloud, openTask, shareLink } from '../../cloud'
import { tr } from '../../lang'
import { addProgress, allDone, amount, count, distance, editItems, inShop, parseAmount, parseItems, steps, taskMessage, type Goal, type Item, type Shop, type State, type Task } from '../../logic'
import { Reminders } from '../../Reminders'
import { alerts, ask, saveAlert, tell, update, useApp } from '../../store'
import { Facts, Fan, Gone, Head } from '../../TaskParts'
import { askDelete, askFinish, Button, C, editShop, editTask, F, ItemField, openRoute, Rows, s, SheetFoot, Symbol, taskBadge, Txt, useFollow, usePad } from '../../ui'

const send = (message: string) => Share.share({ message }).then(() => {}, () => tell(tr('Nie udało się wysłać'), tr('Spróbuj jeszcze raz.')))
/** Z serwerem wysyła link do zadania, a bez niego samą treść. */
async function sendTask(state: State, task: Task) {
  if (!cloud) return send(taskMessage(state, task))
  const link = await shareLink(task.id).catch(() => undefined)
  if (link) return send(`${task.title}\n${link}`)
  ask({ title: tr('Nie udało się zrobić linku'), text: tr('Możesz wysłać samą treść zadania.'), cancel: tr('Anuluj'), choices: [{ label: tr('Wyślij treść'), kind: 'main', run: () => send(taskMessage(state, task)) }] })
}

export default function TaskSheet() {
  const { id, shop } = useLocalSearchParams<{ id: string; shop?: string }>()
  const state = useApp()
  const alert = alerts.use()[id]
  const insets = useSafeAreaInsets()
  const [foot, setFoot] = useState(0)
  const { scroll, follow } = useFollow(foot), pad = usePad(false, foot)
  const [sending, setSending] = useState(false)
  // Wykonane zadanie znika z listy od razu, a arkusz jeszcze zjeżdża, więc pokazuje ostatnie znane.
  const current = state.tasks.find((t) => t.id === id)
  const [task, setTask] = useState(current)
  if (current && current !== task) setTask(current)
  // Gdy zadanie znikło, bo ktoś inny je zrobił albo usunął, arkusz sam się nie zamknie.
  const gone = !current
  useEffect(() => {
    const timer = gone ? setTimeout(() => setTask(undefined), 500) : undefined
    return () => clearTimeout(timer)
  }, [gone])
  const fresh = current?.fresh && current.id
  useEffect(() => { if (fresh) openTask(fresh) }, [fresh])
  if (!task) return <><Gone /><SheetFoot /></> // pusty dół, bo na Androidzie zostałyby stare przyciski
  const name = (id?: string | null) => state.people.find((p) => p.id === id)?.name
  const fan = name(task.fan), doer = state.people.find((p) => p.id === task.doer)
  return (
    <View collapsable={false} style={[s.mission, s.grow]}>{/* inaczej biblioteka arkuszy rozciąga listę na cały arkusz, pod nagłówek i przyciski */}
      <Head sign={taskBadge(task, state).text} group={!!task.group} title={task.title} />
      <ScrollView ref={scroll} {...follow} nestedScrollEnabled indicatorStyle="white" style={s.grow} contentContainerStyle={[t.body, pad]} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {fan && <Fan name={fan} />}
        {!!task.text && <Txt selectable>{task.text}</Txt>}
        {doer && !doer.user && <Button title={`${cloud ? tr('Wyślij link') : tr('Wyślij')}: ${doer.name}`} icon="paperplane.fill" disabled={sending} onPress={() => { setSending(true); sendTask(state, task).finally(() => setSending(false)) }} />}
        <Facts rows={[[tr('Priorytet'), task.big && tr('Duży')], [tr('Grupa'), task.group?.name], [tr('Kto dodał'), task.by], [tr('Zleca'), name(task.from)], [tr('Kto robi'), doer?.name]]} />
        {task.goal && <Progress id={task.id} goal={task.goal} />}
        {(task.items || task.shops) && <Checklist task={task} focus={task.shops?.find((one) => one.id === shop)?.id} show={(y) => scroll.current?.scrollTo({ y: y - 8 })} />}
        <List><Reminders value={alert} place={!task.doer && (!!task.at || !!task.shops?.length)} onChange={(change) => saveAlert(task.id, change)} /></List>
      </ScrollView>
      <SheetFoot onLayout={({ nativeEvent }) => setFoot(nativeEvent.layout.height)} style={[s.strip, t.foot, { paddingBottom: Math.max(16, insets.bottom > 40 ? insets.bottom + 12 : insets.bottom) }]}>
        {task.items?.some((i) => !i.done) ? <Button main disabled title={tr('Zrobione {0}', count(task.items))} style={t.done} onPress={() => {}} /> : <Button main title={tr('Zrobione')} icon="checkmark" style={t.done} onPress={() => askFinish(task, router.back)} />}
        {task.at && <Button title={tr('Wyznacz cel')} icon="arrow.triangle.turn.up.right.diamond.fill" iconOnly onPress={() => openRoute(task.at!)} />}
        {!task.from && <Button title={tr('Edytuj zadanie')} icon="pencil" iconOnly onPress={() => editTask(task)} />}
        <Button title={task.from ? tr('Odrzuć zadanie') : tr('Usuń zadanie')} icon="trash" iconOnly onPress={() => askDelete(task, router.back)} />
      </SheetFoot>
    </View>
  )
}

/** Szare tło listy, a w nim wiersze. */
const List = ({ children }: { children: ReactNode }) => <Rows style={t.list}>{children}</Rows>

function Progress({ id, goal }: { id: string; goal: Goal }) {
  const reached = goal.now >= goal.target
  const add = (by: number) => {
    update((state) => addProgress(state, id, by))
    if (!reached && goal.now + by >= goal.target) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    else Haptics.selectionAsync()
  }
  const run = (sign: number) => (typed: string) => {
    const value = parseAmount(typed)
    if (value) add(sign * value)
    else tell(tr('Wpisz liczbę'), tr('Na przykład 50 albo 12,50.'))
  }
  return (
    <View style={t.goal}>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={tr('Postęp')} accessibilityValue={{ text: tr('{0} z {1}', amount(goal.now), amount(goal.target, goal.unit)) }} style={t.amounts}>
        <Txt style={t.amount}>{amount(goal.now, goal.unit)}</Txt>
        <Txt style={[s.sub, reached && { color: C.pink }]}>{reached ? tr('Cel {0} osiągnięty', amount(goal.target, goal.unit)) : tr('z {0}', amount(goal.target, goal.unit))}</Txt>
      </View>
      <View style={t.bar}><View style={[t.barFill, { width: `${Math.min(100, (goal.now / goal.target) * 100)}%` }]} /></View>
      <View style={t.steps}>
        {steps(goal.target).map((step) => <Button key={step} title={`+${amount(step)}`} onPress={() => add(step)} />)}
        <Button title={tr('Inna ilość')} onPress={() => ask({ title: tr('Ile dodać albo odjąć?'), input: goal.unit || tr('Ilość'), cancel: tr('Anuluj'), choices: [{ label: tr('Dodaj'), kind: 'main', run: run(1) }, { label: tr('Odejmij'), run: run(-1) }] })} />
      </View>
    </View>
  )
}

function Checklist({ task, focus, show }: { task: Task; focus?: string; show: (y: number) => void }) {
  const { me } = useApp()
  const items = task.items ?? [], shops = task.shops ?? []
  const loose = items.filter((i) => !shops.some((shop) => shop.id === i.shop))
  const edit = (change: (items: Item[]) => Item[]) => update((state) => editItems(state, task.id, change))
  const set = (item: Item, change: Partial<Item>) => edit((now) => now.map((i) => (i.id === item.id ? { ...i, ...change } : i)))
  const add = (more: Item[]) => edit((now) => [...now, ...more])
  const options = (item: Item) => ask({
    title: item.text, cancel: tr('Anuluj'), choices: [
      ...shops.filter((shop) => shop.id !== item.shop).map((shop) => ({ label: tr('Kup w: {0}', shop.name), run: () => set(item, { shop: shop.id }) })),
      ...(loose.includes(item) ? [] : [{ label: tr('Kup gdziekolwiek'), run: () => set(item, { shop: undefined }) }]),
      { label: tr('Usuń z listy'), kind: 'danger', run: () => edit((now) => now.filter((i) => i.id !== item.id)) },
    ],
  })
  const row = (item: Item) => (
    <View key={item.id} style={t.item}>
      <Pressable onPress={() => { Haptics.selectionAsync(); set(item, { done: !item.done }) }} onLongPress={() => options(item)} style={({ pressed }) => [t.check, pressed && s.rowPressed]}
        accessibilityRole="checkbox" accessibilityState={{ checked: item.done }} accessibilityLabel={item.text}>
        <View style={t.box}>{item.done && <Symbol name="checkmark" size={16} color="#fff" />}</View>
        <Txt style={[s.shrink, item.done && t.bought]}>{item.text}</Txt>
      </Pressable>
      <IconButton label={tr('Zmień sklep albo usuń: {0}', item.text)} icon="ellipsis" onPress={() => options(item)} />
    </View>
  )
  return (
    <>
      {shops.map((shop) => {
        const here = inShop(items, shop.id)
        return (
          <ShopPart key={`${shop.id} ${focus}`} shop={shop} items={here} focus={focus} far={distance(me, shop.at)} show={show} edit={() => editShop(task, shop.id)}>
            {here.map(row)}
            <AddRow label={tr('Dopisz: {0}', shop.name)} add={(more) => add(more.map((item) => ({ ...item, shop: shop.id })))} />
          </ShopPart>
        )
      })}
      <List>
        {shops.length > 0 && <Txt accessibilityRole="header" style={[t.name, t.loose]}>{tr('Gdziekolwiek')}</Txt>}
        {loose.map(row)}
        <AddRow label={tr('Dopisz do listy')} add={add} />
      </List>
      <Button title={tr('Dodaj sklep')} icon="cart.fill" onPress={() => editShop(task)} />
    </>
  )
}

/** Sklep z listy zadania. Nagłówek zwija i rozwija to, co w nim kupić. Na start zwinięte są sklepy, w których wszystko już kupione, a gdy jeden dotknięto na mapie (`focus`), to wszystkie poza nim. */
function ShopPart({ shop, items, focus, far, show, edit, children }: { shop: Shop; items: Item[]; focus?: string; far?: string; show: (y: number) => void; edit: () => void; children: ReactNode }) {
  const mine = focus === shop.id, bought = allDone(items)
  const [open, setOpen] = useState(focus ? mine : !bought)
  const shown = useRef(!mine)
  return (
    <View onLayout={({ nativeEvent }) => { if (!shown.current) { shown.current = true; show(nativeEvent.layout.y) } }}>
      <List>
        <View style={[t.shop, mine && t.focus]}>
          <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={t.shopName}>
            <Symbol name={bought ? 'checkmark.circle.fill' : 'cart.fill'} size={24} />
            <View style={s.shrink}>
              <Txt numberOfLines={1} style={t.name}>{shop.name}</Txt>
              <Txt style={s.sub}>{[items.length > 0 && count(items), far].filter(Boolean).join(' · ')}</Txt>
            </View>
            <Symbol name="chevron.right" size={14} color={C.dim} style={open && t.turned} />
          </Pressable>
          <IconButton label={tr('Zmień sklep: {0}', shop.name)} icon="pencil" onPress={edit} />
          <Button title={tr('Wyznacz cel: {0}', shop.name)} icon="arrow.triangle.turn.up.right.diamond.fill" iconOnly onPress={() => openRoute(shop.at)} />
        </View>
        {open && children}
      </List>
    </View>
  )
}

const IconButton = ({ label, icon, onPress }: { label: string; icon: 'pencil' | 'ellipsis'; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [t.more, pressed && s.pressed]}><Symbol name={icon} color={C.dim} /></Pressable>
)

/** Pole na końcu listy. Można też wkleić gotową, każda linijka to osobna rzecz. */
function AddRow({ label, add }: { label: string; add: (items: Item[]) => void }) {
  const [draft, setDraft] = useState('')
  const save = (text: string) => { const more = parseItems(text); setDraft(''); if (more.length) add(more) }
  return (
    <View style={t.add}>
      <Symbol name="plus" size={26} color={C.dim} />
      <ItemField label={label} value={draft} placeholder={tr('Dopisz')} style={t.input} onChangeText={setDraft} onEnter={save} onEndEditing={() => save(draft)} />
    </View>
  )
}

const t = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20, gap: 16 },
  foot: { flexDirection: 'row', gap: 8 },
  done: { flex: 1, paddingHorizontal: 4 },
  list: { backgroundColor: 'rgba(255,255,255,.05)' },
  goal: { gap: 8 },
  amounts: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  amount: { fontFamily: F.head, fontSize: 31, lineHeight: 34, letterSpacing: 0.6 },
  bar: { height: 12, borderWidth: 1, borderColor: C.edge, backgroundColor: 'rgba(255,255,255,.15)' },
  barFill: { height: '100%', backgroundColor: C.pink },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  item: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  check: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8 },
  box: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,.6)', backgroundColor: 'rgba(0,0,0,.2)' },
  bought: { color: C.dim, textDecorationLine: 'line-through' },
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: F.head, fontSize: 20, lineHeight: 24, letterSpacing: 0.4, textTransform: 'uppercase' },
  loose: { paddingHorizontal: 12, paddingVertical: 8 },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,.05)' },
  focus: { borderLeftWidth: 4, borderLeftColor: C.pink, paddingLeft: 8 },
  shopName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  turned: { transform: [{ rotate: '90deg' }] },
  add: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12 },
  input: { flex: 1, paddingTop: 0, paddingBottom: 0, marginVertical: 12 },
})
