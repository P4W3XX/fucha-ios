import { NativeTabs } from 'expo-router/native-tabs'
import { addTask, C } from '../../ui'

// Za trybem telefonu idzie tylko mapa, panele są ciemne zawsze, jak w GTA.
const dark = { ios: { experimental_userInterfaceStyle: 'dark' } } as const

export default function Tabs() {
  return (
    <NativeTabs tintColor={C.pink}>
      <NativeTabs.Trigger name="index" unstable_nativeProps={dark}>
        <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} />
        <NativeTabs.Trigger.Label>Mapa</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tasks" unstable_nativeProps={dark}>
        <NativeTabs.Trigger.Icon sf="checklist" />
        <NativeTabs.Trigger.Label>Zadania</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="people" unstable_nativeProps={dark}>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} />
        <NativeTabs.Trigger.Label>Znajomi</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      {/* Przycisk, nie zakładka: `disabled` blokuje przejście, a dotyk otwiera dodawanie. */}
      <NativeTabs.Trigger name="plus" unstable_nativeProps={dark} prominent disabled accessibilityLabel="Dodaj zadanie" listeners={{ tabPress: () => addTask() }}>
        {/* Biały obrazek, bo systemową ikonę w tym przycisku pasek barwi na czarno. */}
        <NativeTabs.Trigger.Icon src={require('../../../assets/plus.png')} renderingMode="original" />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
