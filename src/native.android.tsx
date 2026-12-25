import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { router, Stack, useNavigation, useRoute } from 'expo-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, useColorScheme, useWindowDimensions, View, type ColorValue, type ImageRequireSource, type StyleProp, type ViewInstance, type ViewProps, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { locale, tr } from './lang'
import { C, F, type SFSymbol } from './look'
import type { HeadAction } from './native'
import { tell } from './store'

// To samo co native.tsx, tylko rysowane tak, żeby wyglądało jak na iPhonie.

const back: ImageRequireSource = require('../assets/icon-android/chevron_left.xml'), choose: ImageRequireSource = require('../assets/icon-android/chevron_up_chevron_down.xml')
const ICONS: Record<SFSymbol, ImageRequireSource> = {
  'camera.macro': require('../assets/icon-android/camera_macro.xml'),
  'cart.fill': require('../assets/icon-android/cart_fill.xml'),
  'shippingbox.fill': require('../assets/icon-android/shippingbox_fill.xml'),
  'gift.fill': require('../assets/icon-android/gift_fill.xml'),
  'fork.knife': require('../assets/icon-android/fork_knife.xml'),
  'house.fill': require('../assets/icon-android/house_fill.xml'),
  'wrench.and.screwdriver.fill': require('../assets/icon-android/wrench_and_screwdriver_fill.xml'),
  'car.fill': require('../assets/icon-android/car_fill.xml'),
  'pills.fill': require('../assets/icon-android/pills_fill.xml'),
  'pawprint.fill': require('../assets/icon-android/pawprint_fill.xml'),
  'banknote.fill': require('../assets/icon-android/banknote_fill.xml'),
  'phone.fill': require('../assets/icon-android/phone_fill.xml'),
  'checkmark': require('../assets/icon-android/checkmark.xml'),
  'checklist': require('../assets/icon-android/checklist.xml'),
  'chart.line.uptrend.xyaxis': require('../assets/icon-android/chart_line_uptrend_xyaxis.xml'),
  'checkmark.circle.fill': require('../assets/icon-android/checkmark_circle_fill.xml'),
  'checkmark.seal.fill': require('../assets/icon-android/checkmark_seal_fill.xml'),
  'circle': require('../assets/icon-android/circle.xml'),
  'xmark': require('../assets/icon-android/xmark.xml'),
  'xmark.circle.fill': require('../assets/icon-android/xmark_circle_fill.xml'),
  'person.2.fill': require('../assets/icon-android/person_2_fill.xml'),
  'person.badge.plus': require('../assets/icon-android/person_badge_plus.xml'),
  'heart.fill': require('../assets/icon-android/heart_fill.xml'),
  'chevron.right': require('../assets/icon-android/chevron_right.xml'),
  'trash': require('../assets/icon-android/trash.xml'),
  'mappin': require('../assets/icon-android/mappin.xml'),
  'ellipsis': require('../assets/icon-android/ellipsis.xml'),
  'plus': require('../assets/icon-android/plus.xml'),
  'pencil': require('../assets/icon-android/pencil.xml'),
  'clock.arrow.circlepath': require('../assets/icon-android/clock_arrow_circlepath.xml'),
  'arrow.triangle.turn.up.right.diamond.fill': require('../assets/icon-android/arrow_triangle_turn_up_right_diamond_fill.xml'),
  'paperplane.fill': require('../assets/icon-android/paperplane_fill.xml'),
  'bell.fill': require('../assets/icon-android/bell_fill.xml'),
  'bell.badge.fill': require('../assets/icon-android/bell_badge_fill.xml'),
  'location.fill': require('../assets/icon-android/location_fill.xml'),
  'clock.fill': require('../assets/icon-android/clock_fill.xml'),
  'doc.text.fill': require('../assets/icon-android/doc_text_fill.xml'),
  'hand.raised.fill': require('../assets/icon-android/hand_raised_fill.xml'),
  'map.fill': require('../assets/icon-android/map_fill.xml'),
}
const Icon = ({ source, size, color, style }: { source: ImageRequireSource; size: number; color: ColorValue; style?: StyleProp<ViewStyle> }) => (
  <View aria-hidden style={style}><Image source={source} tintColor={color} fadeDuration={0} style={{ width: size, height: size }} /></View>
)
export const Symbol = ({ name, size = 20, color = C.pink, style }: { name: SFSymbol; size?: number; color?: ColorValue; style?: StyleProp<ViewStyle> }) => <Icon source={ICONS[name]} size={size} color={color} style={style} />

/** Wiersz z menu wyboru. Menu Androida ma swoje kolory i nie pasuje, więc to jest narysowane tutaj. */
export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: (readonly [T, string])[]; onChange: (value: T) => void }) {
  const chosen = options.find(([id]) => id === value)?.[1] ?? ''
  const { height } = useWindowDimensions(), insets = useSafeAreaInsets()
  const row = useRef<ViewInstance>(null)
  const [top, setTop] = useState<number>()
  const close = () => setTop(undefined)
  const tall = Math.min(options.length * 52, height * 0.6)
  return (
    <>
      <Pressable ref={row} accessibilityRole="button" accessibilityLabel={`${label}: ${chosen}`} style={({ pressed }) => [n.row, pressed && n.touched]}
        onPress={() => { Keyboard.dismiss(); row.current?.measureInWindow((_x, y) => setTop(Math.min(y, height - insets.bottom - 16 - tall))) }}>
        <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={[n.text, n.grow]}>{label}</Text>
        <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={[n.text, n.value]}>{chosen}</Text>
        <Icon source={choose} size={14} color={C.dim} />
      </Pressable>
      {top !== undefined && (
        <Over onClose={close}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Zamknij')} onPress={close} style={n.cover} />
          <ScrollView style={[n.menu, { top, maxHeight: tall + 2 }]}>
            {options.map(([id, name]) => (
              <Pressable key={id} accessibilityRole="menuitem" accessibilityState={{ selected: id === value }} onPress={() => { close(); onChange(id) }} style={({ pressed }) => [n.row, pressed && n.touched]}>
                {id === value ? <Symbol name="checkmark" size={18} /> : <View style={n.blank} />}
                <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={[n.text, n.grow]}>{name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </Over>
      )}
    </>
  )
}

/** Wiersz z datą i godziną. */
export function Moment({ at, onChange }: { at: number; onChange: (at: number) => void }) {
  const [open, setOpen] = useState<'date' | 'time'>()
  const date = new Date(at)
  const parts = [['date', date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })], ['time', date.toLocaleTimeString(locale, { timeStyle: 'short' })]] as const
  return (
    <View style={n.row}>
      <Text maxFontSizeMultiplier={1.5} numberOfLines={1} style={[n.text, n.grow]}>{tr('Kiedy?')}</Text>
      {parts.map(([mode, text]) => <Pressable key={mode} accessibilityRole="button" accessibilityLabel={`${tr('Kiedy?')} ${text}`} hitSlop={6} onPress={() => setOpen(mode)} style={({ pressed }) => [n.chip, pressed && n.pressed]}><Text maxFontSizeMultiplier={1.3} style={n.text}>{text}</Text></Pressable>)}
      {open && <DateTimePicker mode={open} value={date} is24Hour={!/[ap]m/i.test(parts[1][1])} minimumDate={new Date()} themeVariant="dark" accentColor={C.pink} positiveButton={{ label: 'OK' }} negativeButton={{ label: tr('Anuluj') }} onDismiss={() => setOpen(undefined)}
        onValueChange={(_, next) => {
          setOpen(undefined)
          if (next.getTime() > Date.now()) onChange(next.getTime())
          else tell(tr('Ta godzina już minęła'), tr('Wybierz późniejszą porę przypomnienia.'))
        }} />}
    </View>
  )
}

/** Szkło jak na stronie. Android nie rozmywa tego, co jest pod spodem, więc jest trochę ciemniejsze. */
export const GLASS = { backgroundColor: 'rgba(23,23,36,.92)', borderWidth: 1, borderColor: C.line } as const
export const Glass = ({ label, style, onPress }: { label: string; style?: StyleProp<ViewStyle>; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [GLASS, n.glass, style, pressed && n.pressed]}><Text maxFontSizeMultiplier={1.5} style={[n.text, { fontFamily: F.bold, color: '#fff' }]}>{label}</Text></Pressable>
)
export const MapTools = ({ locating, is3d, style, onLocate, onTilt }: { locating: boolean; is3d: boolean; style?: StyleProp<ViewStyle>; onLocate: () => void; onTilt: () => void }) => (
  <View style={[GLASS, n.tools, style]}>
    <Pressable accessibilityRole="button" accessibilityLabel={tr('Pokaż moją lokalizację')} disabled={locating} onPress={onLocate} style={({ pressed }) => [n.tool, pressed && n.pressed, locating && n.off]}><Symbol name="location.fill" size={24} color="#fff" /></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={is3d ? tr('Widok płaski') : tr('Widok 3D')} onPress={onTilt} style={({ pressed }) => [n.tool, pressed && n.pressed]}><Text allowFontScaling={false} style={n.tilt}>{is3d ? '2D' : '3D'}</Text></Pressable>
  </View>
)

export const useNight = () => useColorScheme() === 'dark'

export const Over = ({ children, onClose, onShow }: { children: ReactNode; onClose: () => void; onShow?: () => void }) => <Modal onShow={onShow} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>{children}</Modal>

const Round = ({ icon, label, onPress }: { icon: ImageRequireSource; label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={({ pressed }) => [n.round, pressed && n.pressed]}><Icon source={icon} size={20} color={C.text} /></Pressable>
)
/** Tytuł ekranu w zakładce. Przewija się razem ze stroną, jak na stronie w telefonie. */
export function ScreenHead({ title, small, action }: { title: string; small?: boolean; action?: HeadAction }) {
  const { key } = useRoute(), first = useNavigation().getState()?.routes[0].key === key
  return (
    <View style={n.head}>
      {!first && <Round icon={back} label={tr('Wstecz')} onPress={router.back} />}
      <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3} style={[n.title, small ? [n.small, n.grow] : n.big]}>{title}</Text>
      {action && !action.hidden ? <Round icon={ICONS[action.icon]} label={action.label} onPress={action.onPress} /> : small && <View style={n.gap} />}
    </View>
  )
}

/** Nagłówek arkusza rysuje sam arkusz, bo Android go tam nie ma. */
export const SheetClose = ({ title, label = tr('Zamknij'), onClose = router.back, children }: { title: string; label?: string; onClose?: () => void; children?: ReactNode }) => (
  <View style={n.sheet}>
    <View style={n.side}><Round icon={ICONS.xmark} label={label} onPress={onClose} /></View>
    <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3} style={[n.title, n.small, n.shrink]}>{title}</Text>
    <View style={[n.side, n.right]}>{children}</View>
  </View>
)
export const SheetButtons = ({ title, save, disabled, onSave, onClose }: { title: string; save: string; disabled: boolean; onSave: () => void; onClose?: () => void }) => (
  <SheetClose title={title} label={tr('Anuluj')} onClose={onClose}>
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onSave} style={({ pressed }) => [n.save, disabled && n.off, pressed && n.pressed]}><Text maxFontSizeMultiplier={1.3} style={n.saveText}>{save}</Text></Pressable>
  </SheetClose>
)
/** Treść arkusza sięga tu zawsze pod dół ekranu, więc przyciski muszą leżeć osobno, przyklejone do dołu. */
export const SheetFoot = (props: ViewProps) => <Stack.Screen options={{ unstable_sheetFooter: () => <View {...props} /> }} />

/** Wysokość klawiatury. Android sam nie robi pod nią miejsca. */
export function useKeys() {
  const [keys, setKeys] = useState(0)
  useEffect(() => {
    const watch = [Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => setKeys(endCoordinates.height)), Keyboard.addListener('keyboardDidHide', () => setKeys(0))]
    return () => watch.forEach((one) => one.remove())
  }, [])
  return keys
}
const BAR = 88 // pasek zakładek razem z odstępami
/** Zapas wokół przewijanej strony: na zegar, pasek zakładek i klawiaturę. tab: strona w zakładce, below: wysokość przyklejonych przycisków */
export function usePad(tab: boolean, below = 0) {
  const insets = useSafeAreaInsets()
  const keys = useKeys()
  return { paddingTop: tab ? insets.top + 8 : undefined, paddingBottom: 32 + Math.max(keys && keys + (below || insets.bottom), below || insets.bottom + (tab ? BAR : 0)) }
}

const n = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  touched: { backgroundColor: C.press },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,23,36,.4)' },
  menu: { position: 'absolute', right: 16, width: 280, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: '#343441' },
  blank: { width: 18 },
  text: { fontFamily: F.text, fontSize: 17, lineHeight: 23, color: C.soft },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  value: { flexShrink: 1, color: C.dim },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: C.cardUp },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.85 },
  off: { opacity: 0.4 },
  glass: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 24 },
  tools: { borderRadius: 28 },
  tool: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  tilt: { fontFamily: F.show, fontSize: 25, lineHeight: 30, color: '#fff' },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(255,255,255,.1)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginBottom: 16 },
  title: { fontFamily: F.head, textTransform: 'uppercase', color: C.text },
  big: { flex: 1, paddingLeft: 4, fontSize: 44, lineHeight: 56, letterSpacing: 0.4 },
  small: { fontSize: 24, lineHeight: 32, textAlign: 'center' },
  gap: { width: 44 },
  sheet: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  side: { flex: 1, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  save: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.pink },
  saveText: { fontFamily: F.bold, fontSize: 17, lineHeight: 23, color: C.onPink },
})
