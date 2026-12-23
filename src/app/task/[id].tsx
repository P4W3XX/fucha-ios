import * as Haptics from 'expo-haptics'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { ActionSheetIOS, Alert, Keyboard, Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native'
import { addProgress, amount, count, distance, editItems, nearby, parseAmount, parseItems, progress, reminderText, steps, taskMessage, type Goal, type Item, type LngLat, type Shop, type Task } from '../../logic'
import { useBlocked } from '../../notify'
import { update, useApp } from '../../store'
import { askDelete, askFinish, Badge, Bar, Button, C, editTask, goToMap, s, Symbol, taskBadge } from '../../ui'

const directions = (at: LngLat) => Linking.openURL(`https://maps.apple.com/?daddr=${at[1]},${at[0]}`)

export default function TaskSheet() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const state = useApp()
  const scroll = useRef<ScrollViewInstance>(null)
  // Wykonane zadanie znika z listy od razu, a arkusz jeszcze zjeżdża, więc pokazuje ostatnie znane.
  const current = state.tasks.find((t) => t.id === id)
  const [task, setTask] = useState(current)
  if (current && current !== task) setTask(current)
  const near = !!task && nearby({ ...state, tasks: [task] }).length > 0
  const blocked = useBlocked(near)
  if (!task) return null
  const fan = state.people.find((p) => p.id === task.fan), doer = state.people.find((p) => p.id === task.doer)
  const reminder = reminderText(task)
  const facts = [task.big && 'Duży priorytet', doer && `Robi ${doer.name}`, !task.goal && progress(task), task.at && distance(state.me, task.at)].filter(Boolean).join(' · ')
  return (
    <ScrollView ref={scroll} contentContainerStyle={t.sheet} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
      onContentSizeChange={() => { if (Keyboard.isVisible()) scroll.current?.scrollToEnd() }}>{/* nowa pozycja spycha pole „Dopisz” pod klawiaturę */}
      <View style={t.head}>
        <Badge {...taskBadge(task, state)} size={48} />
        <View style={s.grow}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[s.title, t.title]}>{task.title}</Text>
          {!!facts && <Text style={s.sub}>{facts}</Text>}
        </View>
        <Button title="Edytuj zadanie" icon="pencil" iconOnly onPress={() => editTask(task)} />
      </View>
      {fan && <View style={s.inline}><Text style={[s.number, { color: C.pink }]}>+1</Text><Symbol name="heart.fill" /><Text style={s.body}>{fan.name} to doceni</Text></View>}
      {reminder && <View style={s.inline}><Symbol name="bell.fill" /><Text style={s.body}>Przypomnienie: {reminder}</Text></View>}
      {near && <View style={s.inline}><Symbol name="location.fill" /><Text style={s.body}>Przypomnienie, gdy będziesz blisko</Text></View>}
      {blocked && (near || reminder) && <Button wide title="Włącz powiadomienia" icon="bell.badge.fill" onPress={() => router.push('/alerts')} />}
      {!!task.text && <Text selectable style={[s.body, t.text]}>{task.text}</Text>}
      {task.goal && <Progress id={task.id} goal={task.goal} />}
      {doer && <Button wide title={`Wyślij: ${doer.name}`} icon="paperplane.fill" onPress={() => { Share.share({ message: taskMessage(state, task) }).catch(() => Alert.alert('Nie udało się otworzyć wysyłania', 'Spróbuj jeszcze raz.')) }} />}
      <View style={t.buttons}>
        <Button main wide title="Zrobione" icon="checkmark" style={s.grow} onPress={() => askFinish(task, router.back)} />
        {task.at && <Button title="Wyznacz cel" icon="arrow.triangle.turn.up.right.diamond.fill" iconOnly onPress={() => directions(task.at!)} />}
        <Button title="Usuń zadanie" icon="trash" iconOnly onPress={() => askDelete(task, router.back)} />
      </View>
      {(task.items || task.shops) && <Checklist task={task} />}
    </ScrollView>
  )
}

function Progress({ id, goal }: { id: string; goal: Goal }) {
  const reached = goal.now >= goal.target
  const add = (by: number) => {
    const before = goal.now < goal.target
    update((state) => addProgress(state, id, by))
    if (before && goal.now + by >= goal.target) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    else Haptics.selectionAsync()
  }
  const ask = () => {
    const run = (sign: number) => (typed?: string) => {
      const value = parseAmount(typed ?? '')
      if (value) add(sign * value)
      else Alert.alert('Wpisz liczbę', 'Na przykład 50 albo 12,50.')
    }
    Alert.prompt('Ile dodać albo odjąć?', goal.unit || undefined, [
      { text: 'Anuluj', style: 'cancel' }, { text: 'Dodaj', onPress: run(1) }, { text: 'Odejmij', onPress: run(-1) },
    ], 'plain-text', '', 'decimal-pad')
  }
  return (
    <View style={[s.card, t.goal]}>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Postęp" accessibilityValue={{ text: `${amount(goal.now)} z ${amount(goal.target, goal.unit)}` }} style={t.amounts}>
        <Text maxFontSizeMultiplier={1.4} style={s.title}>{amount(goal.now, goal.unit)}</Text>
        <Text style={[s.sub, reached && { color: C.pink }]}>{reached ? `Cel ${amount(goal.target, goal.unit)} osiągnięty` : `z ${amount(goal.target, goal.unit)}`}</Text>
      </View>
      <Bar goal={goal} size={10} />
      <View style={t.steps}>
        {steps(goal.target).map((step) => <Button key={step} title={`+${amount(step)}`} onPress={() => add(step)} />)}
        <Button title="Inna ilość" onPress={ask} />
      </View>
    </View>
  )
}

function Checklist({ task }: { task: Task }) {
  const { me } = useApp()
  const [draft, setDraft] = useState('')
  const items = task.items ?? [], shops = task.shops ?? []
  const loose = items.filter((i) => !shops.some((shop) => shop.id === i.shop))
  const edit = (change: (items: Item[]) => Item[]) => update((state) => editItems(state, task.id, change))
  const set = (item: Item, change: Partial<Item>) => edit((now) => now.map((i) => (i.id === item.id ? { ...i, ...change } : i)))
  const toggle = (item: Item) => { Haptics.selectionAsync(); set(item, { done: !item.done }) }
  const add = () => { const more = parseItems(draft); setDraft(''); if (more.length) edit((now) => [...now, ...more]) }
  const openShop = (shop?: Shop) => { goToMap(); router.push({ pathname: '/shop', params: { id: task.id, ...(shop && { shop: shop.id }) } }) }
  const options = (item: Item) => {
    const choices = [
      ...shops.filter((shop) => shop.id !== item.shop).map((shop) => ({ label: `Kup w: ${shop.name}`, run: () => set(item, { shop: shop.id }) })),
      ...(loose.includes(item) ? [] : [{ label: 'Kup gdziekolwiek', run: () => set(item, { shop: undefined }) }]),
      { label: 'Usuń z listy', run: () => edit((now) => now.filter((i) => i.id !== item.id)) },
    ]
    ActionSheetIOS.showActionSheetWithOptions({
      title: item.text, options: [...choices.map((c) => c.label), 'Anuluj'], destructiveButtonIndex: choices.length - 1, cancelButtonIndex: choices.length, userInterfaceStyle: 'dark',
    }, (index) => choices[index]?.run())
  }
  const row = (item: Item) => (
    <Pressable key={item.id} onPress={() => toggle(item)} onLongPress={() => options(item)} style={({ pressed }) => [t.item, pressed && s.rowPressed]}
      accessibilityRole="checkbox" accessibilityState={{ checked: item.done }} accessibilityLabel={item.text}
      accessibilityActions={[{ name: 'options', label: 'Zmień sklep albo usuń' }]} onAccessibilityAction={() => options(item)}>
      <Symbol name={item.done ? 'checkmark.circle.fill' : 'circle'} size={24} color={item.done ? C.pink : C.dim} />
      <Text style={[s.body, t.itemText, item.done && t.itemDone]}>{item.text}</Text>
    </Pressable>
  )
  return (
    <>
      {shops.map((shop) => {
        const here = items.filter((i) => i.shop === shop.id)
        return (
          <View key={shop.id} style={s.card}>
            <View style={t.shop}>
              <Pressable onPress={() => openShop(shop)} style={({ pressed }) => [t.shopName, pressed && t.pressed]} accessibilityRole="button" accessibilityLabel={[shop.name, distance(me, shop.at)].filter(Boolean).join(', ')} accessibilityHint="Zmienia nazwę, miejsce i rzeczy">
                <Symbol name="cart.fill" size={22} />
                <View style={s.grow}>
                  <Text style={[s.body, t.strong]}>{shop.name}</Text>
                  <Text style={s.sub}>{[here.length > 0 && count(here), distance(me, shop.at)].filter(Boolean).join(' · ')}</Text>
                </View>
                <Symbol name="pencil" color={C.dim} />
              </Pressable>
              <Button title={`Wyznacz cel: ${shop.name}`} icon="arrow.triangle.turn.up.right.diamond.fill" iconOnly onPress={() => directions(shop.at)} />
            </View>
            {here.map(row)}
          </View>
        )
      })}
      <View style={s.card}>
        {shops.length > 0 && loose.length > 0 && <Text accessibilityRole="header" style={[s.sub, t.loose]}>Gdziekolwiek</Text>}
        {loose.map(row)}
        <View style={t.item}>
          <Symbol name="plus" size={24} color={C.dim} />
          {/* multiline, bo zwykłe pole gubi podział na linie przy wklejaniu listy */}
          <TextInput multiline submitBehavior="submit" value={draft} onChangeText={setDraft} onSubmitEditing={add} onEndEditing={add}
            placeholder="Dopisz" accessibilityLabel="Dopisz do listy" placeholderTextColor={C.dim} selectionColor={C.pink} keyboardAppearance="dark" style={[s.body, t.itemText]} />
        </View>
      </View>
      <Button wide title="Dodaj sklep" icon="cart.badge.plus" onPress={() => openShop()} />
    </>
  )
}

const t = StyleSheet.create({
  sheet: { padding: 24, paddingTop: 32, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { paddingTop: 4 },
  text: { lineHeight: 24 },
  goal: { padding: 16, gap: 8 },
  amounts: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
  itemText: { flex: 1, paddingTop: 0, paddingBottom: 0 },
  itemDone: { color: C.dim, textDecorationLine: 'line-through' },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 12, paddingVertical: 8 },
  shopName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  strong: { fontWeight: '600' },
  pressed: { opacity: 0.6 },
  loose: { marginLeft: 16, marginTop: 12 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
})
