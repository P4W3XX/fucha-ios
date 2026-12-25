import * as Haptics from 'expo-haptics'
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'
import { Pressable, StyleSheet, View } from 'react-native'
import { tr } from '../../lang'
import { C, type SFSymbol } from '../../look'
import { GLASS } from '../../native.android'
import { useApp } from '../../store'
import { addTask, s, Symbol, Txt } from '../../ui'

const TABS: [string, SFSymbol, string][] = [['index', 'map.fill', tr('Mapa')], ['tasks', 'checklist', tr('Zadania')], ['people', 'person.2.fill', tr('Znajomi')]]

export default function Layout() {
  return ( // history: po zamknięciu zadania wraca zakładka, z której ktoś je otworzył
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }} tabBar={(props) => <Bar {...props} />}>
      {TABS.map(([name]) => <Tabs.Screen key={name} name={name} />)}
      <Tabs.Screen name="plus" />
    </Tabs>
  )
}

/** Pasek jak na stronie w telefonie: szklana kapsułka z zakładkami i osobny okrągły plus. */
function Bar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { tasks, people, groups } = useApp()
  const news: Record<string, string | false | undefined> = { tasks: tasks.some((t) => t.fresh) && tr('Nowe zadanie'), people: (people.some((p) => p.status === 'received') || groups?.some((g) => g.by)) && tr('Nowe zaproszenie') }
  return (
    <>
      {insets.bottom > 40 && <View pointerEvents="none" style={[b.fade, { height: insets.bottom + 12 }]} />}
      <View pointerEvents="box-none" style={[b.bar, { bottom: insets.bottom + 12 }]}>
        <View accessibilityRole="tablist" style={[GLASS, b.tabs]}>
          {TABS.map(([name, icon, label]) => {
            const route = state.routes.find((one) => one.name === name)!, on = state.routes[state.index].key === route.key
            const press = () => {
              const { defaultPrevented } = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }) // drugie dotknięcie wraca na początek zakładki
              if (!on && !defaultPrevented) navigateToTab(route.key)
            }
            return (
              <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={[label, news[name]].filter(Boolean).join(', ')} onPress={press} style={({ pressed }) => [s.center, b.tab, (on || pressed) && b.on]}>
                <View><Symbol name={icon} size={24} color={on ? C.pink : C.text} />{news[name] && <View style={b.dot} />}</View>
                <Txt allowFontScaling={false} numberOfLines={1} style={[b.label, on && { color: C.pink }]}>{label}</Txt>
              </Pressable>
            )
          })}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Dodaj zadanie')} onPress={() => { Haptics.selectionAsync(); addTask() }} style={({ pressed }) => [GLASS, s.center, b.plus, pressed && s.pressed]}><Symbol name="plus" size={26} color="#fff" /></Pressable>
      </View>
    </>
  )
}

const b = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundImage: 'linear-gradient(0deg, rgba(23,23,36,.85) 0%, rgba(23,23,36,.6) 60%, rgba(23,23,36,0) 100%)' }, // telefon z trzema przyciskami: białe przyciski są czytelne na jasnej mapie
  bar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 12 },
  tabs: { flex: 1, height: 64, flexDirection: 'row', padding: 4, borderRadius: 32 },
  tab: { flex: 1, borderRadius: 28 },
  on: { backgroundColor: 'rgba(255,255,255,.1)' },
  label: { ...s.bold, fontSize: 11, lineHeight: 15, color: C.text },
  dot: { position: 'absolute', top: -4, right: -8, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: C.edge, backgroundColor: C.fresh },
  plus: { width: 64, height: 64, borderRadius: 32 },
})
