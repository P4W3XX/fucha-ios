import { Button as NativeButton, Host, Label } from '@expo/ui/swift-ui'
import { accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, labelStyle, tint } from '@expo/ui/swift-ui/modifiers'
import { router } from 'expo-router'
import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import type { ReactNode } from 'react'
import { Alert, StyleSheet, Text, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native'
import { initials, missing, myInitials, profileOf, type Goal, type Icon, type State, type Task } from './logic'
import { finish, update } from './store'

/** cardDusk: ciemna karta na fiolet, bo jasna zjada tam kontrast */
export const C = { pink: '#ff86ae', ink: '#1e1e2c', dark: '#171724', card: '#2c2b3e', cardDusk: 'rgba(23,23,36,.4)', onPink: '#33172a', text: '#f4f3f8', dim: '#b9b7c8', line: 'rgba(255,255,255,.12)' }
/** Bebas tylko w tytułach i na mapie, reszta to systemowy font iPhone'a. */
export const HEAD = 'BebasNeue-Regular'

type SFSymbol = Extract<SymbolViewProps['name'], string>

export const Symbol = ({ name, size = 17, color = C.pink }: { name: SFSymbol; size?: number; color?: ColorValue }) => (
  <SymbolView name={name} size={size} tintColor={color} />
)

/** Kafelek zadania: ciemny z różowym znakiem, a przy dużym priorytecie różowy z ciemnym. Znak to obrazek, inicjały albo emoji. `pin` dodaje dzióbek na mapę. */
export function Badge({ text, icon, love, big, pin, size = 40 }: { text: string; icon?: Icon; love?: boolean; big?: boolean; pin?: boolean; size?: number }) {
  const back = big ? C.pink : C.dark, front = big ? C.dark : C.pink
  return (
    <View accessibilityElementsHidden style={{ width: size, height: size }}>
      {pin && <View style={[s.badgeTail, { left: size / 2 - 6, backgroundColor: back }]} />}
      <View style={[s.badge, { borderRadius: size * 0.26, backgroundColor: back }, !pin && !big && s.badgeEdge]}>
        {icon ? <Symbol name={icon} size={size * 0.64} color={front} /> : <Text allowFontScaling={false} style={[s.badgeText, { fontSize: size * 0.56, color: front }]}>{text}</Text>}
      </View>
      {love && <View style={s.badgeHeart}><Symbol name="heart.fill" size={24} color={C.dark} /><View style={s.badgeHeartTop}><Symbol name="heart.fill" size={18} /></View></View>}
    </View>
  )
}

const OUTLINE = [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5], [-1, -1], [1, -1], [-1, 1], [1, 1]]
/** Biały napis z ciemnym konturem jak na mapie w GTA. React Native nie ma konturu, więc pod spodem leżą przesunięte kopie. */
export const MapTag = ({ children }: { children: string }) => (
  <View>
    {OUTLINE.map(([x, y]) => <Text key={`${x},${y}`} allowFontScaling={false} numberOfLines={1} style={[s.mapTag, s.mapTagEdge, { transform: [{ translateX: x }, { translateY: y }] }]}>{children}</Text>)}
    <Text allowFontScaling={false} numberOfLines={1} style={s.mapTag}>{children}</Text>
  </View>
)

export const myBadge = (state: State) => { const profile = profileOf(state); return profile.emoji || myInitials(profile) }
export const taskBadge = (task: Task, state: State) => {
  const who = state.people.find((p) => p.id === (task.fan ?? task.doer))
  return { text: who ? initials(who.name) : myBadge(state), icon: task.icon, love: !!task.fan, big: task.big }
}

/** Systemowy szklany przycisk, zawsze barwiony, bo czyste szkło ginie na jasnej mapie. Bez `icon` pokazuje sam tekst, z `iconOnly` samą ikonę. */
export function Button({ title, icon, iconOnly, main, wide, onPress, style }:
  { title: string; icon?: SFSymbol; iconOnly?: boolean; main?: boolean; wide?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Host matchContents={wide ? { vertical: true } : true} colorScheme="dark" style={style}>
      <NativeButton onPress={onPress} modifiers={[
        buttonStyle('glassProminent'), buttonBorderShape(iconOnly ? 'circle' : 'capsule'), controlSize('large'),
        tint(main ? C.pink : C.card), accessibilityLabel(title),
      ]}>
        <Label title={title} systemImage={icon} modifiers={[
          labelStyle(iconOnly ? 'iconOnly' : icon ? 'titleAndIcon' : 'titleOnly'),
          font({ textStyle: 'headline' }), foregroundStyle(main ? C.onPink : C.text),
          ...(iconOnly ? [frame({ width: 24, height: 24 })] : wide ? [frame({ maxWidth: 1000 })] : []),
        ]} />
      </NativeButton>
    </Host>
  )
}

export function Empty({ icon, title, text, children }: { icon: SFSymbol; title: string; text: string; children?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Symbol name={icon} size={44} />
      <Text accessibilityRole="header" style={s.title}>{title}</Text>
      <Text style={[s.sub, { textAlign: 'center', marginBottom: 12 }]}>{text}</Text>
      {children}
    </View>
  )
}

export const Bar = ({ goal, size = 6 }: { goal: Goal; size?: number }) => (
  <View style={[s.bar, { height: size, borderRadius: size / 2 }]}><View style={[s.barFill, { width: `${Math.min(100, (goal.now / goal.target) * 100)}%`, borderRadius: size / 2 }]} /></View>
)

/** Zadanie z miejscem albo sklepem otwiera się nad mapą. Bez nich nie ma tam czego pokazać, więc lista zostaje w tle. */
export const showTask = (task: Task) => {
  const onMap = (!!task.at || !!task.shops?.length) && !router.canDismiss() // otwarty arkusz zostaje pod spodem, żeby nie zgubić wpisanego tekstu
  if (onMap) router.navigate('/')
  router.push({ pathname: '/task/[id]', params: { id: task.id, ...(!onMap && { dim: 'yes' }) } })
}
/** Miejsce wskazuje się na mapie, a arkusz zadania bywa otwarty nad listą zadań. */
export const goToMap = () => { if (router.canDismiss()) router.back(); router.navigate('/') }
export const editTask = (task: Task) => { goToMap(); router.push({ pathname: '/add', params: { id: task.id, ...(!task.at && { place: 'no' }) } }) }
/** Dodawanie zawsze dzieje się nad mapą. */
export const addTask = (doer?: string) => { router.navigate('/'); router.push({ pathname: '/add', params: doer ? { doer } : {} }) }

/** Kończy od razu, chyba że czegoś brakuje do celu albo na liście. */
export const askFinish = (task: Task, before?: () => void) => {
  const end = () => { before?.(); finish(task) }
  const left = missing(task)
  if (!left) return end()
  Alert.alert(left.title, left.text, [
    { text: 'Wróć', style: 'cancel' }, { text: 'Zakończ', onPress: end }])
}

export const askDelete = (task: Task, after?: () => void) => Alert.alert(`Usunąć zadanie „${task.title}”?`, undefined, [
  { text: 'Anuluj', style: 'cancel' },
  { text: 'Usuń', style: 'destructive', onPress: () => { after?.(); update((state) => ({ ...state, tasks: state.tasks.filter((t) => t.id !== task.id) })) } },
])

export const s = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 8 },
  dusk: { backgroundImage: 'linear-gradient(25deg, #452b54 0%, #5e3c69 45%, #93517f 100%)' }, // ekran kontaktów z GTA
  section: { fontSize: 15, fontWeight: '600', color: C.dim, marginTop: 16, marginLeft: 16 },
  card: { backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 26, borderCurve: 'continuous', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12 },
  rowPressed: { backgroundColor: 'rgba(255,255,255,.1)' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 72, backgroundColor: 'rgba(255,255,255,.18)' },
  grow: { flex: 1, gap: 2 },
  title: { fontFamily: HEAD, fontSize: 34, color: C.text, letterSpacing: 0.4 },
  body: { fontSize: 17, color: C.text },
  sub: { fontSize: 15, lineHeight: 20, color: C.dim },
  mapTag: { fontFamily: HEAD, fontSize: 20, lineHeight: 24, color: '#fff', paddingHorizontal: 2, textAlign: 'center' },
  mapTagEdge: { position: 'absolute', left: 0, right: 0, color: C.dark },
  bar: { alignSelf: 'stretch', marginTop: 6, backgroundColor: 'rgba(255,255,255,.15)', overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.pink },
  number: { fontSize: 17, fontWeight: '600', color: C.text, fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 64, paddingHorizontal: 24 },
  badge: { flex: 1, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  badgeEdge: { borderWidth: 1, borderColor: C.line }, // na ciemnym panelu ciemny kafelek inaczej ginie
  badgeTail: { position: 'absolute', bottom: -5, width: 12, height: 12, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  badgeText: { fontFamily: HEAD, paddingTop: 2 },
  badgeHeart: { position: 'absolute', top: -10, right: -11, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  badgeHeartTop: { position: 'absolute' },
})
