import { NativeTabs } from 'expo-router/native-tabs'
import { tr } from '../../lang'
import { useApp } from '../../store'
import { addTask, C } from '../../ui'

// Za trybem telefonu idzie tylko mapa, panele są ciemne zawsze, jak w GTA.
const dark = { ios: { experimental_userInterfaceStyle: 'dark' } } as const

export default function Tabs() {
  const { tasks, people, groups } = useApp()
  const fresh = tasks.some((t) => t.fresh)
  const calls = people.some((p) => p.status === 'received') || groups?.some((g) => g.by)
  return (
    // history: po zamknięciu zadania wraca zakładka, z której ktoś je otworzył. Badge bez liczby, bo iPhone pisze ją na biało, a na żółtym jej nie widać.
    <NativeTabs tintColor={C.pink} badgeBackgroundColor={C.fresh} backBehavior="history">
      <NativeTabs.Trigger name="index" unstable_nativeProps={dark}>
        <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} />
        <NativeTabs.Trigger.Label>{tr('Mapa')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tasks" unstable_nativeProps={dark} accessibilityLabel={fresh ? `${tr('Zadania')}, ${tr('Nowe zadanie')}` : undefined}>
        <NativeTabs.Trigger.Icon sf="checklist" />
        <NativeTabs.Trigger.Label>{tr('Zadania')}</NativeTabs.Trigger.Label>
        {fresh && <NativeTabs.Trigger.Badge />}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="people" unstable_nativeProps={dark} accessibilityLabel={calls ? `${tr('Znajomi')}, ${tr('Nowe zaproszenie')}` : undefined}>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
        <NativeTabs.Trigger.Label>{tr('Znajomi')}</NativeTabs.Trigger.Label>
        {calls && <NativeTabs.Trigger.Badge />}
      </NativeTabs.Trigger>
      {/* Przycisk, nie zakładka: `disabled` blokuje przejście, a dotyk otwiera dodawanie. */}
      <NativeTabs.Trigger name="plus" unstable_nativeProps={dark} prominent disabled accessibilityLabel={tr('Dodaj zadanie')} listeners={{ tabPress: () => addTask() }}>
        {/* Biały obrazek, bo systemową ikonę w tym przycisku pasek barwi na czarno. */}
        <NativeTabs.Trigger.Icon src={require('../../../assets/plus.png')} renderingMode="original" />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
