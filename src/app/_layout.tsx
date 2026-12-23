import * as Haptics from 'expo-haptics'
import { clearLastNotificationResponse, getPermissionsAsync, useLastNotificationResponse } from 'expo-notifications'
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router'
import { useEffect, useEffectEvent, useRef } from 'react'
import { AccessibilityInfo, Animated, AppState, StyleSheet, Text, useAnimatedValue, View } from 'react-native'
import { nearby, reminders, taskOf } from '../logic'
import { syncReminders } from '../notify'
import { done, update, useApp } from '../store'
import { C, HEAD, s, showTask, Symbol } from '../ui'

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, primary: C.pink, background: C.ink, card: C.ink, text: C.text, border: C.line } }
const sheet = { presentation: 'formSheet', sheetGrabberVisible: true, sheetLargestUndimmedDetentIndex: 0, contentStyle: { backgroundColor: C.ink },
  headerTitleStyle: { fontFamily: HEAD, fontSize: 24, color: C.text } } as const

export default function Layout() {
  const state = useApp()
  const { tasks, people } = state
  const started = !!state.started
  const path = usePathname()
  const tapped = useLastNotificationResponse()

  const sync = useEffectEvent(() => (started ? syncReminders(reminders(state, Date.now()), nearby(state)) : syncReminders([], [])))
  useEffect(() => { sync() }, [tasks, people, started])
  // Także po powrocie do apki, bo wtedy mogła dojść zgoda albo zmienić się 20 najbliższych miejsc.
  useEffect(() => {
    const watch = AppState.addEventListener('change', (now) => { if (now === 'active') sync() })
    return () => watch.remove()
  }, [])

  // Pierwsze zadanie, własne albo otrzymane, raz tłumaczy, po co są powiadomienia.
  const known = useRef(tasks.length)
  const explain = useEffectEvent(async () => {
    if (state.alertsShown || (await getPermissionsAsync()).granted) return
    update((now) => ({ ...now, alertsShown: true }))
    router.push('/alerts')
  })
  useEffect(() => {
    if (tasks.length > known.current) explain()
    known.current = tasks.length
  }, [tasks.length])

  useEffect(() => {
    if (!tapped || !started) return
    clearLastNotificationResponse()
    const task = taskOf(state, tapped.notification.request.identifier)
    if (task && path !== `/task/${task.id}`) showTask(task)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- jedno dotknięcie powiadomienia otwiera zadanie raz
  }, [tapped, started])

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false, statusBarStyle: 'light' }}>
        <Stack.Protected guard={started} redirectTo="welcome">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task/[id]" options={({ route }) => ({ ...sheet, sheetAllowedDetents: [0.44, 1], ...((route.params as { dim?: string }).dim && { sheetLargestUndimmedDetentIndex: 'none' }) })} />
          <Stack.Screen name="add" options={({ route }) => ({ ...sheet, headerShown: true, title: (route.params as { id?: string } | undefined)?.id ? 'Edytuj zadanie' : 'Nowe zadanie', sheetAllowedDetents: [0.5, 1] })} />
          <Stack.Screen name="shop" options={{ ...sheet, headerShown: true, title: 'Sklep', sheetAllowedDetents: [0.5, 1] }} />
          <Stack.Screen name="contact" options={{ ...sheet, headerShown: true, title: 'Nowa osoba', sheetAllowedDetents: [0.6, 1], sheetLargestUndimmedDetentIndex: 'none' }} />
          <Stack.Screen name="alerts" options={{ ...sheet, sheetAllowedDetents: 'fitToContents', sheetLargestUndimmedDetentIndex: 'none' }} />
          <Stack.Screen name="privacy" options={{ ...sheet, headerShown: true, title: 'Prywatność', sheetAllowedDetents: [1], sheetLargestUndimmedDetentIndex: 'none' }} />
          <Stack.Screen name="icon" options={{ ...sheet, headerShown: true, title: 'Twoja ikonka', sheetAllowedDetents: [0.44] }} />
        </Stack.Protected>
        <Stack.Protected guard={!started}>
          <Stack.Screen name="welcome" />
        </Stack.Protected>
      </Stack>
      <Done />
    </ThemeProvider>
  )
}

/** Wielkie "Zadanie wykonane" jak po misji. */
function Done() {
  const task = done.use()
  const fade = useAnimatedValue(0)
  useEffect(() => {
    if (!task) return
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    AccessibilityInfo.announceForAccessibility(`Zadanie wykonane. ${task.name ? `${task.name} to docenia` : task.title}`)
    fade.setValue(0)
    Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(fade, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) done.set(undefined) })
  }, [task, fade])
  if (!task) return null
  return (
    <Animated.View pointerEvents="none" style={[d.banner, { opacity: fade }]}>
      <Text style={d.title}>Zadanie wykonane</Text>
      <View style={s.inline}><Text style={s.body}>{task.name ? `${task.name} to docenia` : task.title}</Text>{task.name && <Symbol name="heart.fill" />}</View>
    </Animated.View>
  )
}

const d = StyleSheet.create({
  banner: { position: 'absolute', top: '26%', left: 0, right: 0, paddingVertical: 16, alignItems: 'center', backgroundImage: 'linear-gradient(90deg, rgba(23,23,36,0) 0%, rgba(23,23,36,.95) 25%, rgba(23,23,36,.95) 75%, rgba(23,23,36,0) 100%)' },
  title: { fontFamily: HEAD, fontSize: 48, color: C.pink },
})
