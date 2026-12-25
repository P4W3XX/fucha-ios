import { router, useIsFocused, type Href } from 'expo-router'
import { Children, Fragment, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Image, Keyboard, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View, type ImageRequireSource, type PressableProps, type ScrollViewInstance, type ScrollViewProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { tr } from './lang'
import { initials, missing, myInitials, profileOf, RELATIONS, typeItem, type Goal, type ItemText, type LngLat, type Past, type Person, type Relation, type State, type Task } from './logic'
import { C, F, type SFSymbol } from './look'
import { Symbol, usePad } from './native'
import { ask, finish, maps, saveMaps, update, type Maps } from './store'

export * from './native'
export { C, F }

/** Duży nagłówek. Ciasna interlinia ucina to, co jest nad wielką literą, np. kropkę w „Ż”, a zapas u góry ją odsłania i niczego nie przesuwa. */
export const HEAD = { fontFamily: F.head, textTransform: 'uppercase', paddingTop: 6, marginTop: -6 } as const

/** Tekst w piśmie apki, bo React Native nie ma jednego domyślnego fontu. */
export const Txt = ({ style, ...rest }: TextProps) => <Text maxFontSizeMultiplier={1.5} style={[s.text, style]} {...rest} />

/** Postacie do profilu. Adresy są takie jak na stronie, bo zapisują się na koncie. */
export const FACES: [string, string, ImageRequireSource][] = [
  ['/faces/loki.webp', tr('Loki i żółte okulary'), require('../assets/faces/loki.webp')], ['/faces/warkocze.webp', tr('Dwa warkocze'), require('../assets/faces/warkocze.webp')],
  ['/faces/czapka.webp', tr('Czapka daszkiem do tyłu'), require('../assets/faces/czapka.webp')], ['/faces/okulary.webp', tr('Proste włosy i okulary'), require('../assets/faces/okulary.webp')],
  ['/faces/broda.webp', tr('Krótkie włosy i broda'), require('../assets/faces/broda.webp')], ['/faces/krecone.webp', tr('Kręcone włosy'), require('../assets/faces/krecone.webp')],
  ['/faces/zimowa.webp', tr('Zimowa czapka'), require('../assets/faces/zimowa.webp')], ['/faces/opaska.webp', tr('Warkoczyki i opaska'), require('../assets/faces/opaska.webp')],
  ['/faces/luzak.webp', tr('Okulary na głowie'), require('../assets/faces/luzak.webp')], ['/faces/kok.webp', tr('Blond kok'), require('../assets/faces/kok.webp')],
]
/** Znak osoby na całe pole: postać albo inicjały. */
export function Sign({ text, size, color }: { text: string; size: number; color: string }) {
  const face = FACES.find(([id]) => id === text)?.[2]
  return face ? <Image source={face} style={s.fill} /> : <Text allowFontScaling={false} style={{ fontFamily: F.head, fontSize: size * 0.56, lineHeight: size * 0.7, color }}>{text.startsWith('/') ? '?' : text}</Text>
}

type BadgeLook = { text: string; icon?: SFSymbol; love?: boolean; big?: boolean; fresh?: boolean; group?: boolean; size?: number }
/** Kafelek zadania: ciemny z różowym znakiem, a przy dużym priorytecie różowy z ciemnym. Znak to obrazek, postać albo inicjały. */
export function Badge({ text, icon, love, big, fresh, group, size = 40 }: BadgeLook) {
  const front = big ? C.dark : C.pink
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <View style={[s.badge, { borderRadius: size * 0.26 }, big ? s.badgeBig : s.badgeSmall]}>
        {icon ? <Symbol name={icon} size={size * 0.6} color={front} /> : <Sign text={text} size={size} color={front} />}
      </View>
      {love && <Love />}
      {fresh && <Fresh />}
      {group && <Corner icon="person.2.fill" style={s.crew} />}
    </View>
  )
}
/** Kółko przy nowym zadaniu. Z lewej, bo z prawej bywa serce i koszyk. */
const Fresh = () => <View style={s.fresh} />
const Love = () => <View style={s.love}><Symbol name="heart.fill" size={25} color={C.edge} /><View style={s.loveTop}><Symbol name="heart.fill" size={19} color={C.heart} /></View></View>
/** Znaczek w rogu: wspólne zadanie całej grupy albo sklep. */
export const Corner = ({ icon, size = 22, style }: { icon: SFSymbol; size?: number; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.corner, { width: size, height: size, borderRadius: size / 2 }, style]}><Symbol name={icon} size={size * 0.6} /></View>
)

/** To samo na mapie, z dzióbkiem i konturem: duży priorytet jest różowy, a zwykły czarny. */
export const PinBadge = ({ text, icon, love, big, fresh, size = 38 }: BadgeLook) => (
  <View style={[s.center, { width: size, height: size }]}>
    <Image source={big ? require('../assets/pin-big.png') : require('../assets/pin.png')} style={{ position: 'absolute', left: -size / 19, top: -size / 19, width: (size * 42) / 38, height: (size * 48) / 38 }} />
    {icon ? <Symbol name={icon} size={size * 0.6} color={big ? C.edge : C.mapPink} /> : <Sign text={text} size={size * 1.07} color={big ? C.edge : C.mapPink} />}
    {love && <Love />}
    {fresh && <Fresh />}
  </View>
)

const OUTLINE = [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]
/** Biały napis z ciemnym konturem jak na mapie w GTA. React Native nie ma konturu, więc pod spodem leżą przesunięte kopie. */
export const MapTag = ({ children }: { children: string }) => (
  <View style={s.shrink}>
    {OUTLINE.map(([x, y]) => <Text key={`${x},${y}`} allowFontScaling={false} numberOfLines={1} style={[s.mapTag, s.mapTagEdge, { transform: [{ translateX: x }, { translateY: y }] }]}>{children}</Text>)}
    <Text allowFontScaling={false} numberOfLines={1} style={s.mapTag}>{children}</Text>
  </View>
)
/** Autorzy mapy, w brzmieniu z OpenFreeMap. OpenStreetMap wymaga, żeby było ich widać na starcie, a po 5 sekundach wystarcza „i” z linkami. */
/** still: przy zdjęciu mapy podpis zostaje na stałe, bo nie ma obok „i” */
export function MapCredit({ still }: { still?: boolean }) {
  const { top } = useSafeAreaInsets(), { fontScale } = useWindowDimensions() // „i” rośnie z tekstem w telefonie
  const [on, setOn] = useState(true)
  useEffect(() => {
    if (still) return
    const wait = setTimeout(() => setOn(false), 6000)
    return () => clearTimeout(wait)
  }, [still])
  return on && <View pointerEvents="none" style={[s.credit, { top: top + 6, left: still ? 16 : 20 + 22 * fontScale }]}><Text allowFontScaling={false} style={s.creditText}>{'OpenFreeMap © OpenMapTiles\nData from OpenStreetMap'}</Text></View>
}

export const myBadge = (state: State) => { const profile = profileOf(state); return profile.emoji || myInitials(profile) }
export const personInitials = ({ name }: Person) => initials(name.replace(/^@/, ''))
/** faces: false = same inicjały zamiast postaci, tak jest na mapie */
export const taskBadge = (task: Pick<Task, 'fan' | 'doer' | 'from' | 'icon' | 'big' | 'fresh' | 'group'>, state: State, faces = true) => {
  const who = state.people.find((p) => p.id === (task.fan ?? task.doer ?? task.from))
  return { text: task.group ? initials(task.group.name) : who ? (faces && who.emoji) || personInitials(who) : faces ? myBadge(state) : myInitials(profileOf(state)), icon: task.icon, love: !!task.fan, big: task.big, fresh: task.fresh, group: !!task.group }
}

/** Kwadrat osoby. */
export const Face = ({ text, size = 40 }: { text: string; size?: number }) => (
  <View aria-hidden style={[s.center, { width: size, height: size, backgroundColor: C.pink, overflow: 'hidden' }]}><Sign text={text} size={size} color={C.onPink} /></View>
)

type Look = { title: string; icon?: SFSymbol; iconOnly?: boolean; main?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; onPress: () => void }
/** Przycisk jak na stronie. Bez `icon` pokazuje sam tekst, z `iconOnly` samą ikonę. */
export const Button = ({ title, icon, iconOnly, main, disabled, style, onPress }: Look) => {
  const color = main ? C.onPink : C.text
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, iconOnly ? s.buttonIcon : s.buttonWide, { backgroundColor: main ? C.pink : C.cardUp }, style, pressed && s.pressed, disabled && s.off]}>
      {icon && <Symbol name={icon} color={color} />}
      {!iconOnly && <Txt numberOfLines={1} adjustsFontSizeToFit style={[s.bold, s.shrink, { color }]}>{title}</Txt>}
    </Pressable>
  )
}

export const MAPS: Record<Maps, string> = { google: 'Google Maps', apple: 'Apple Maps' }
/** Trasa w wybranych mapach. Pyta tylko za pierwszym razem, a potem wybór zmienia się w profilu. */
export function openRoute([lng, lat]: LngLat) {
  const route = (one: Maps) => Linking.openURL(one === 'apple' ? `https://maps.apple.com/?daddr=${lat},${lng}` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`)
  const chosen = maps.get()
  if (chosen) return void route(chosen)
  ask({
    title: tr('Gdzie otworzyć trasę?'), text: tr('Zapamiętamy wybór. Zmienisz go w swoim profilu.'), cancel: tr('Anuluj'),
    choices: (Object.keys(MAPS) as Maps[]).map((one) => ({ label: MAPS[one], run: () => { saveMaps(one); route(one) } })),
  })
}

export const Empty = ({ icon, title, text, children }: { icon: SFSymbol; title: string; text: string; children?: ReactNode }) => (
  <View style={s.empty}>
    <Symbol name={icon} size={52} />
    <Txt accessibilityRole="header" style={s.title}>{title}</Txt>
    <Txt style={[s.sub, s.emptyText]}>{text}</Txt>
    {children}
  </View>
)

export const Bar = ({ goal }: { goal: Goal }) => (
  <View style={s.bar}><View style={[s.barFill, { width: `${Math.min(100, (goal.now / goal.target) * 100)}%` }]} /></View>
)

/** Trzyma pole z kursorem nad klawiaturą, bo nowy wiersz spycha je pod nią, a iPhone sam go nie wysuwa. `below` to wysokość tego, co jest pod przewijaną stroną. */
export function useFollow(below = 0) {
  const scroll = useRef<ScrollViewInstance>(null)
  const seen = useRef({ y: 0, height: 0 })
  const follow: ScrollViewProps = {
    scrollEventThrottle: 16,
    onScroll: ({ nativeEvent }) => { seen.current.y = nativeEvent.contentOffset.y },
    onLayout: ({ nativeEvent }) => { seen.current.height = nativeEvent.layout.height },
    onContentSizeChange: () => {
      const field = TextInput.State.currentlyFocusedInput(), content = scroll.current?.getInnerViewRef()
      if (field && content) field.measureLayout(content, (_left, top, _width, height) => {
        const y = top + height + 14 + Math.max(0, (Keyboard.metrics()?.height ?? 0) - below) - seen.current.height
        if (y > seen.current.y) scroll.current?.scrollTo({ y })
      })
    },
  }
  return { scroll, follow }
}
/** Przewijany ekran. Musi być pierwszy i bez opakowania, inaczej duży tytuł nie chowa się przy przewijaniu. head: tytuł zakładki, który na Androidzie jest częścią strony */
export function Page({ head, children, ...rest }: ScrollViewProps & { head?: ReactNode }) {
  // Po schowaniu klawiatury iPhone sam cofa stronę na miejsce, ale tylko gdy zmieni się jej margines, stąd ten jeden punkt.
  const [nudge, setNudge] = useState(0)
  useEffect(() => {
    const hidden = Keyboard.addListener('keyboardDidHide', () => setNudge((n) => 1 - n))
    return () => hidden.remove()
  }, [])
  const { scroll, follow } = useFollow()
  const inside = process.env.EXPO_OS === 'android'
  const page = (
    // Klawiatura przesuwa każdą otwartą stronę, więc ta schowana pod arkuszem ma to wyłączone. A bez scrollToOverflowEnabled górę strony zakryłby nagłówek. nestedScrollEnabled: na Androidzie palec na stronie przesuwa też jej arkusz.
    <ScrollView ref={scroll} {...follow} nestedScrollEnabled indicatorStyle="white" style={s.screen} contentContainerStyle={[s.page, usePad(!!head)]} contentInsetAdjustmentBehavior="automatic" automaticallyAdjustKeyboardInsets={useIsFocused()} scrollToOverflowEnabled contentInset={{ bottom: nudge }}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" {...rest}>{inside && head}{children}</ScrollView>
  )
  return inside ? page : <>{head}{page}</>
}
/** Dół arkusza o wysokości treści. Na iPhonie miejsce na kreskę u dołu ekranu dodaje on sam, a na telefonie z przyciskiem jej nie ma. */
export function useFoot() {
  const { bottom } = useSafeAreaInsets()
  return { paddingBottom: process.env.EXPO_OS === 'android' ? bottom + 16 : bottom ? 0 : 16 }
}
/** Duży znak i nazwa na górze profilu. */
export const Hero = ({ sign, name }: { sign: string; name: string }) => (
  <View style={s.hero}><Face text={sign} size={108} /><Txt accessibilityRole="header" style={[s.title, s.heroName]}>{name}</Txt></View>
)

/** Ramka z wierszami i cienką linią między nimi. */
export const Rows = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  // Własny klucz wiersza, a nie numer, bo inaczej dopisana rzecz tworzy pole pod sobą od nowa i chowa klawiaturę.
  <View style={[s.card, style]}>{(Children.toArray(children) as ReactElement[]).map((row, n) => <Fragment key={row.key}>{n > 0 && <View style={s.line} />}{row}</Fragment>)}</View>
)
export const Section = ({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) => (
  <View style={s.section}>
    {title && <Txt accessibilityRole="header" style={s.sectionTitle}>{title}</Txt>}
    <Rows>{children}</Rows>
    {footer && <Txt style={s.footer}>{footer}</Txt>}
  </View>
)
/** Wiersz, który da się dotknąć. */
export const Tap = ({ style, ...rest }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) => (
  <Pressable accessibilityRole="button" style={({ pressed }) => [s.row, style, pressed && s.rowPressed]} {...rest} />
)

/** Wiersz, który coś robi, np. „Dodaj zadanie”. */
export const Action = ({ title, icon, color = icon ? C.pink : C.soft, onPress }: { title: string; icon?: SFSymbol; color?: string; onPress: () => void }) => (
  <Tap onPress={onPress}>{icon && <Symbol name={icon} />}<Txt style={[s.grow, { color }]}>{title}</Txt></Tap>
)

/**
 * Pole w wierszu formularza. Podpis jest w środku, więc czytnik ekranu dostaje go osobno.
 * `lineBreakModeIOS` wyrównuje styl z systemowym: bez niego React Native po pierwszej literze wpisuje tekst od nowa i gubi litery wpisywane w tej chwili.
 */
export const Field = ({ label, style, ...rest }: { label: string } & TextInputProps) => (
  <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={C.dim} maxLength={80} autoCorrect={false} returnKeyType="done" lineBreakModeIOS={rest.multiline ? undefined : 'tail'} keyboardAppearance="dark" selectionColor={C.pink} maxFontSizeMultiplier={1.5} style={[s.field, style]} {...rest} />
)
/**
 * Pole listy: Enter albo wklejona lista kończy rzecz, a kursor zostaje na następną.
 * Jest `multiline`, bo zwykłe pole gubi podział na linie przy wklejaniu, i bez `submitBehavior`, bo tylko Enter będący znakiem w tekście trzyma się kolejności z literami.
 * shortcut: gdy w ok. 50 ms po Enterze w środku słowa przyjdzie litera, kursor staje przed nią, do poprawy, jeśli ktoś naprawdę na to trafi.
 */
export function ItemField({ label, style, onChangeText, onEnter, ...rest }: { label: string; onChangeText: (text: string) => void; onEnter: (text: string) => void } & TextInputProps) {
  const field = useRef<ItemText>({ before: '', own: rest.value ?? '', after: '' })
  const [measured, setMeasured] = useState(rest.value)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- React Native mierzy pole jeszcze z poprzednim tekstem, więc po Enterze byłoby za wysokie, a zmiana `testID` każe zmierzyć je drugi raz
  useLayoutEffect(() => setMeasured(rest.value), [rest.value])
  return (
    <TextInput multiline testID={measured} accessibilityLabel={label} placeholderTextColor={C.dim} returnKeyType="next" keyboardAppearance="dark" selectionColor={C.pink} maxFontSizeMultiplier={1.5} style={[s.text, style]} {...rest}
      onChangeText={(value) => {
        const { done, ...next } = typeItem(field.current, value)
        field.current = next
        if (done === undefined) onChangeText(next.own)
        else onEnter(done)
      }} />
  )
}
// Kolory z iPhone'a, bo Android ma własne.
const [TRACK, THUMB] = process.env.EXPO_OS === 'android' ? [{ true: C.pink, false: 'rgba(255,255,255,.2)' }, '#fff'] : [{ true: C.pink }]
export const Toggle = ({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) => (
  <View style={[s.row, disabled && s.off]}>
    <Txt style={s.grow}>{label}</Txt>
    <Switch accessibilityLabel={label} value={on} disabled={disabled} onValueChange={onChange} trackColor={TRACK} thumbColor={THUMB} ios_backgroundColor="rgba(255,255,255,.2)" style={s.middle} />
  </View>
)

/** Kim jest ta osoba. */
export const RelationPicker = ({ value, onPick }: { value: Relation; onPick: (relation: Relation) => void }) => (
  <Section title={tr('Kto to?')} footer={tr('Druga połówka i rodzina zbierają serduszka za zadania.')}>
    {(Object.keys(RELATIONS) as Relation[]).map((one) => (
      <Tap key={one} accessibilityRole="radio" accessibilityState={{ checked: value === one }} onPress={() => onPick(one)}>
        <Txt style={s.grow}>{RELATIONS[one]}</Txt>
        {value === one && <Symbol name="checkmark" size={18} />}
      </Tap>
    ))}
  </Section>
)

/** Zapisuje chwilę po dotknięciu, bo iPhone dopiero po schowaniu klawiatury kończy poprawiać ostatnie słowo i „paczkę” zapisałoby się jako „paczk”. Tak samo „Gotowe” zaraz po ostatniej literze wysłałoby hasło bez niej. */
export function useSettled(run: () => void) {
  const [pressed, setPressed] = useState(0)
  const latest = useEffectEvent(run)
  useEffect(() => {
    if (!pressed) return
    const wait = setTimeout(() => latest(), 150)
    return () => clearTimeout(wait)
  }, [pressed])
  return () => { Keyboard.dismiss(); setPressed((n) => n + 1) }
}

/** Gdzie jest użytkownik, pilnuje tego _layout. sheet: otwarty jest arkusz, map: pod nim albo bez niego widać mapę, back: na mapę przeszła apka, a nie palec, więc po zamknięciu arkusza wraca poprzednia zakładka */
export const here = { sheet: false, map: true, back: false }
const toMap = () => { if (!here.map) here.back = here.map = true; router.navigate('/') }
/** Zadanie z miejscem albo sklepem otwiera się nad mapą. Bez nich nie ma tam czego pokazać, więc lista zostaje w tle. shop: od razu ten sklep */
export const showTask = (task: Task, shop?: string) => {
  const place = !!task.at || !!task.shops?.length
  if (place && !here.sheet) toMap() // a otwarty arkusz zostaje pod spodem, żeby nie zgubić wpisanego tekstu
  router.push({ pathname: '/task/[id]', params: { id: task.id, ...(shop && { shop }), ...((!place || !here.map || here.sheet) && { dim: 'yes' }) } })
}
/** Wykonane zadanie z historii. */
export const showPast = (past: Past) => {
  if (past.at) toMap()
  router.push({ pathname: '/past/[id]', params: { id: past.id, ...(!past.at && { dim: 'yes' }) } })
}
/** Formularz z celownikiem leży zawsze nad mapą. Zastępuje otwarte zadanie, a po zapisaniu wraca się do niego. */
const overMap = (form: Href) => {
  if (here.sheet && here.map) return router.replace(form)
  if (here.sheet) router.back()
  toMap()
  router.push(form)
}
export const editTask = (task: Task) => overMap({ pathname: '/add', params: { id: task.id, ...(!task.at && { place: 'no' }) } })
export const editShop = (task: Task, shop?: string) => overMap({ pathname: '/shop', params: { id: task.id, ...(shop && { shop }) } })
export const addTask = (doer?: string) => overMap({ pathname: '/add', params: doer ? { doer } : {} })
/** „21.01,52.23” z adresu ekranu na miejsce, a wszystko inne na undefined. */
export const parseAt = (text?: string) => {
  const [lng, lat, ...rest] = (text ?? '').split(',').map((part) => parseFloat(part))
  return rest.length || !(Math.abs(lng) <= 180 && Math.abs(lat) <= 85) ? undefined : [lng, lat] as LngLat
}
/** Kończy od razu, chyba że czegoś brakuje do celu albo na liście. */
export const askFinish = (task: Task, before?: () => void) => {
  const end = () => { before?.(); finish(task) }
  const left = missing(task)
  if (!left) return end()
  ask({ ...left, cancel: tr('Wróć'), choices: [{ label: tr('Zakończ'), kind: 'main', run: end }] })
}
export const askDelete = (task: Task, before?: () => void) => ask({
  title: tr('{0} zadanie „{1}”?', task.from ? tr('Odrzucić') : tr('Usunąć'), task.title), text: task.group ? tr('Zniknie u całej grupy.') : task.from && tr('Osoba, która je zleciła, dowie się o tym.'), cancel: tr('Anuluj'),
  choices: [{ label: task.from ? tr('Odrzuć') : tr('Usuń'), kind: 'danger', run: () => { before?.(); update((state) => ({ ...state, tasks: state.tasks.filter((t) => t.id !== task.id) })) } }],
})

export const s = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundImage: 'linear-gradient(165deg, #343441, #23232f)' }, // panele jak na stronie
  mission: { backgroundImage: 'linear-gradient(160deg, #2c2c3a, #20202e)' }, // okienko zadania z GTA
  edge: { borderTopWidth: 4, borderTopColor: '#f17ca9' }, // tylko przy ostrych rogach, bo okrągłe rogi arkuszy ucinają kreskę
  strip: { backgroundColor: C.strip, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.15)', paddingHorizontal: 20, paddingVertical: 16 },
  page: { padding: 16, paddingBottom: 32 },
  text: { fontFamily: F.text, fontSize: 17, lineHeight: 23, color: C.soft },
  bold: { fontFamily: F.bold },
  sub: { fontSize: 15, lineHeight: 20, color: C.dim },
  footer: { fontSize: 13, lineHeight: 18, color: C.dim, paddingHorizontal: 16, paddingTop: 8 },
  hero: { alignItems: 'center', gap: 12, marginBottom: 24 },
  heroName: { fontSize: 44, lineHeight: 46, textAlign: 'center' },
  title: { ...HEAD, fontSize: 36, lineHeight: 40, letterSpacing: 0.7, color: C.text },
  section: { marginBottom: 20 },
  sectionTitle: { fontFamily: F.head, fontSize: 20, lineHeight: 26, letterSpacing: 0.4, textTransform: 'uppercase', color: C.text, paddingHorizontal: 4, paddingBottom: 8 },
  card: { backgroundColor: C.card },
  line: { height: 1, backgroundColor: C.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  tall: { minHeight: 64, paddingVertical: 10 },
  rowPressed: { backgroundColor: C.press },
  field: { fontFamily: F.text, fontSize: 17, color: C.soft, minHeight: 52, paddingHorizontal: 16 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  middle: { alignSelf: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  segments: { flexDirection: 'row', gap: 4, padding: 6 },
  segment: { flex: 1, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  segmentOn: { backgroundColor: C.pink },
  segmentText: { fontSize: 15 },
  number: { fontFamily: F.bold, fontVariant: ['tabular-nums'] },
  button: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonWide: { paddingHorizontal: 20 },
  buttonIcon: { width: 48, flexShrink: 0 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.85 },
  off: { opacity: 0.4 },
  bar: { alignSelf: 'stretch', height: 6, borderRadius: 3, marginTop: 6, backgroundColor: 'rgba(255,255,255,.15)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3, backgroundColor: C.pink },
  empty: { alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 64 },
  emptyText: { textAlign: 'center', marginBottom: 12 },
  badge: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badgeSmall: { backgroundColor: C.dark, borderWidth: 1, borderColor: C.line },
  badgeBig: { backgroundColor: C.pink, borderWidth: 2, borderColor: C.pink },
  fresh: { position: 'absolute', top: -6, left: -6, width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.edge, backgroundColor: C.fresh },
  love: { position: 'absolute', top: -11, right: -12, width: 25, height: 25, alignItems: 'center', justifyContent: 'center' },
  loveTop: { position: 'absolute' },
  corner: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff', backgroundColor: C.dark },
  crew: { position: 'absolute', right: -8, bottom: -8 },
  mapTag: { fontFamily: F.head, fontSize: 21, lineHeight: 24, color: '#fff', paddingHorizontal: 3, textAlign: 'center' },
  credit: { position: 'absolute', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: 'rgba(23,23,36,.7)' },
  creditText: { fontFamily: F.text, fontSize: 11, lineHeight: 14, color: '#fff' },
  mapTagEdge: { position: 'absolute', left: 0, right: 0, color: '#1f202d' },
})
