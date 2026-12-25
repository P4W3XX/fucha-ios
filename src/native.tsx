import { DatePicker, Button as GlassButton, Host, HStack, Menu, Picker, Spacer, Image as SwiftImage, Text as SwiftText, VStack } from '@expo/ui/swift-ui'
import { accessibilityLabel, buttonBorderShape, buttonStyle, contentShape, controlSize, disabled, dynamicTypeSize, environment, font, foregroundStyle, frame, glassEffect, labelsHidden, lineLimit, padding, pickerStyle, shapes, tag } from '@expo/ui/swift-ui/modifiers'
import { NativeModule, requireNativeModule } from 'expo'
import { router, Stack } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useSyncExternalStore, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type ColorValue, type StyleProp, type ViewProps, type ViewStyle } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'
import { lang, tr } from './lang'
import { C, F, type SFSymbol } from './look'

// Kawałki, które iPhone daje sam. Na Androidzie zastępuje je native.android.tsx z tymi samymi nazwami.

/** Sama ozdoba, więc czytnik ekranu ją pomija, inaczej czytałby jej angielską nazwę. */
export const Symbol = ({ name, size = 20, color = C.pink, style }: { name: SFSymbol; size?: number; color?: ColorValue; style?: StyleProp<ViewStyle> }) => (
  <SymbolView accessibilityElementsHidden name={name} size={size} tintColor={color} resizeMode="scaleAspectFit" style={style} />
)

/** Tekst w polach systemowych rośnie z ustawieniem telefonu podobnie jak Txt, bo większy nie mieści się w wierszu. */
const GROW = [dynamicTypeSize({ max: 'xxxLarge' })]
const small = font({ family: F.text, size: 17 })
/** Wiersz z systemowym menu wyboru. */
export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: (readonly [T, string])[]; onChange: (value: T) => void }) {
  const chosen = options.find(([id]) => id === value)?.[1] ?? ''
  return (
    <Host modifiers={GROW} style={n.select} colorScheme="dark" seedColor={C.pink}>
      <Menu modifiers={[accessibilityLabel(`${label}: ${chosen}`)]} label={
        <HStack spacing={12} modifiers={[padding({ horizontal: 16 }), frame({ maxWidth: 10000, minHeight: 52 }), contentShape(shapes.rectangle())]}>
          <SwiftText modifiers={[small, foregroundStyle(C.soft), lineLimit(1)]}>{label}</SwiftText>
          <Spacer />
          <SwiftText modifiers={[small, foregroundStyle(C.dim), lineLimit(1)]}>{chosen}</SwiftText>
          <SwiftImage systemName="chevron.up.chevron.down" size={13} color={C.dim} />
        </HStack>}>
        <Picker selection={value} onSelectionChange={onChange} modifiers={[pickerStyle('inline'), labelsHidden()]}>
          {options.map(([id, name]) => <SwiftText key={id} modifiers={[tag(id)]}>{name}</SwiftText>)}
        </Picker>
      </Menu>
    </Host>
  )
}

/** Wiersz z datą i godziną. */
export const Moment = ({ at, onChange }: { at: number; onChange: (at: number) => void }) => (
  <Host modifiers={GROW} style={{ height: 52 }} alignment="leading" ignoreSafeArea="all" colorScheme="dark" seedColor={C.pink}>
    {/* Data pisze się sama w języku telefonu, więc inny język apki trzeba podać. */}
    <DatePicker title={tr('Kiedy?')} displayedComponents={['date', 'hourAndMinute']} selection={new Date(at)} range={{ start: new Date() }} onDateChange={(date) => onChange(date.getTime())}
      modifiers={[small, foregroundStyle(C.soft), padding({ horizontal: 16 }), environment('locale', navigator.languages[0]?.startsWith(lang) ? '' : lang)]} />
  </Host>
)

/** Szklany przycisk z napisem. */
export const Glass = ({ label, style, onPress }: { label: string; style?: StyleProp<ViewStyle>; onPress: () => void }) => (
  <Host matchContents modifiers={GROW} colorScheme="dark" style={style}>
    <GlassButton label={label} onPress={onPress} modifiers={[buttonStyle('glass'), buttonBorderShape('capsule'), controlSize('large'), font({ family: F.bold, size: 17 }), foregroundStyle('#fff')]} />
  </Host>
)

const TOOL = [frame({ width: 54, height: 54 }), contentShape(shapes.rectangle())] // cały kwadrat reaguje na dotyk
/** Lokalizacja i widok 3D na mapie. Szkło jak w pasku na dole, trochę ciemniejsze, żeby białe znaki było widać na jasnych ulicach. */
export const MapTools = ({ locating, is3d, style, onLocate, onTilt }: { locating: boolean; is3d: boolean; style?: StyleProp<ViewStyle>; onLocate: () => void; onTilt: () => void }) => (
  <Host matchContents modifiers={GROW} colorScheme="dark" style={style}>
    <VStack spacing={0} modifiers={[glassEffect({ glass: { variant: 'regular', interactive: true, tint: 'rgba(23,23,36,.3)' }, shape: 'capsule' })]}>
      <GlassButton onPress={onLocate} modifiers={[buttonStyle('plain'), disabled(locating), accessibilityLabel(tr('Pokaż moją lokalizację'))]}>
        <SwiftImage systemName="location.fill" color="#fff" modifiers={[font({ size: 20, weight: 'semibold' }), ...TOOL]} />
      </GlassButton>
      <GlassButton onPress={onTilt} modifiers={[buttonStyle('plain'), accessibilityLabel(is3d ? tr('Widok płaski') : tr('Widok 3D'))]}>
        <SwiftText modifiers={[font({ family: F.show, size: 25 }), foregroundStyle('#fff'), ...TOOL]}>{is3d ? '2D' : '3D'}</SwiftText>
      </GlassButton>
    </VStack>
  </Host>
)

declare class NearModule extends NativeModule<{ theme(): void }> { night: boolean }
const Near = requireNativeModule<NearModule>('Near')
/** Motyw telefonu. Zwykłe useColorScheme mówi tu zawsze „ciemny”, bo okno apki jest ciemne na stałe. */
export const useNight = () => useSyncExternalStore((check) => { const watch = Near.addListener('theme', check); return () => watch.remove() }, () => Near.night)

/** Kładzie okienko nad wszystkim, także nad otwartym arkuszem. onClose: przycisk Wstecz, który ma tylko Android */
export const Over = ({ children }: { children: ReactNode; onClose: () => void; onShow?: () => void }) => <FullWindowOverlay>{children}</FullWindowOverlay>

export type HeadAction = { icon: SFSymbol; label: string; hidden?: boolean; onPress: () => void }
/** Nagłówek ekranu w zakładce. small: bez dużego tytułu */
export const ScreenHead = ({ title, small, action }: { title: string; small?: boolean; action?: HeadAction }) => (
  <>
    <Stack.Screen options={{ title: title.toUpperCase(), ...(small && { headerLargeTitleEnabled: false }) }} />
    {action && <Stack.Toolbar placement="right"><Stack.Toolbar.Button icon={action.icon} hidden={action.hidden} accessibilityLabel={action.label} onPress={action.onPress} /></Stack.Toolbar>}
  </>
)

/** Tytuł i krzyżyk w nagłówku arkusza. */
export const SheetClose = ({ title, label = tr('Zamknij'), onClose = router.back }: { title: string; label?: string; onClose?: () => void }) => (
  <>
    <Stack.Screen options={{ title: title.toUpperCase() }} />
    <Stack.Toolbar placement="left"><Stack.Toolbar.Button icon="xmark" accessibilityLabel={label} onPress={onClose} /></Stack.Toolbar>
  </>
)
/** Tytuł, krzyżyk i zapis w nagłówku formularza. */
export const SheetButtons = ({ title, save, disabled, onSave, onClose }: { title: string; save: string; disabled: boolean; onSave: () => void; onClose?: () => void }) => (
  <>
    <SheetClose title={title} label={tr('Anuluj')} onClose={onClose} />
    {/* Zwykły różowy przycisk paska ma zawsze biały napis, a ten słabo widać. */}
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.View hidesSharedBackground>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onSave} style={({ pressed }) => [n.save, disabled && n.off, pressed && n.pressed]}><Text maxFontSizeMultiplier={1.5} style={n.saveText}>{save}</Text></Pressable>
      </Stack.Toolbar.View>
    </Stack.Toolbar>
  </>
)
/** Przyciski na dole arkusza, który ma dwie wysokości. */
export const SheetFoot = (props: ViewProps) => <View {...props} />
/** Wysokość klawiatury, gdy apka musi sama zrobić pod nią miejsce. iPhone robi to sam. */
export const useKeys = () => 0
/** Zapas wokół przewijanej strony. iPhone dodaje go sam. tab: strona w zakładce, below: wysokość przyklejonych przycisków */
export const usePad = (_tab: boolean, _below = 0): ViewStyle | undefined => undefined

const n = StyleSheet.create({
  select: { height: 52, alignSelf: 'stretch' },
  save: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 22, backgroundColor: C.pink },
  saveText: { fontFamily: F.bold, fontSize: 17, lineHeight: 23, color: C.onPink },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.85 },
  off: { opacity: 0.4 },
})
