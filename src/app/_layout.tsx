import * as Haptics from 'expo-haptics'
import { clearLastNotificationResponse, getPermissionsAsync, useLastNotificationResponse } from 'expo-notifications'
import { DarkTheme, router, Stack, ThemeProvider, usePathname, useSegments } from 'expo-router'
import { useEffect, useEffectEvent, useRef, type ReactElement } from 'react'
import { AccessibilityInfo, Animated, AppState, StyleSheet, useAnimatedValue, View } from 'react-native'
import { taskOf } from '../alerts'
import { watchNews } from '../background'
import { cloud, watchAccount } from '../cloud'
import { Dialog, News } from '../Dialog'
import { tr } from '../lang'
import { tempNick } from '../logic'
import { syncReminders } from '../notify'
import { alerts, done, signedIn, tour, useApp } from '../store'
import { C, F, here, s, showTask, Symbol, Txt } from '../ui'

const android = process.env.EXPO_OS === 'android', headerShown = !android // na Androidzie arkusz sam rysuje swój nagłówek (SheetClose)
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, primary: C.pink, background: C.dark, card: C.dark, text: C.text, border: C.line } }
const sheet = { presentation: 'formSheet', sheetGrabberVisible: true, sheetLargestUndimmedDetentIndex: 0, contentStyle: { backgroundColor: C.dark }, headerTitleStyle: { fontFamily: F.head, fontSize: 24, color: C.text }, ...(android && { sheetCornerRadius: 28 }) } as const
const over = { ...sheet, sheetLargestUndimmedDetentIndex: 'none' } as const // przyciemnia to, co jest pod spodem
const fitted = { ...over, sheetAllowedDetents: 'fitToContents', contentStyle: { backgroundColor: C.strip } } as const
const EXPLAINED = 'grand-favor-zgody' // czy było już okienko o powiadomieniach

export default function Layout() {
  const { tasks, people, started, profile } = useApp()
  const reminders = alerts.use(), showTour = tour.use(), signed = signedIn.use()
  const naming = signed && !!profile && tempNick(profile.nick) // po pierwszym wejściu przez Google
  const ready = cloud ? signed && !naming : !!started
  const tapped = useLastNotificationResponse()

  useEffect(watchAccount, [])
  useEffect(() => { if (cloud) watchNews(signed) }, [signed])
  useEffect(() => { syncReminders() }, [tasks, people, reminders])
  // Także po powrocie do apki, bo wtedy mogła dojść zgoda albo zmienić się 20 najbliższych miejsc.
  useEffect(() => {
    const watch = AppState.addEventListener('change', (now) => { if (now === 'active') syncReminders() })
    return () => watch.remove()
  }, [])
  useTabReturn()

  useEffect(() => { if (ready && showTour) router.push('/tour') }, [ready, showTour])
  // Pierwsze zadanie, własne albo otrzymane, raz tłumaczy, po co są powiadomienia.
  const known = useRef(tasks.length)
  useEffect(() => {
    const more = ready && tasks.length > known.current
    known.current = ready ? tasks.length : 0 // po zalogowaniu liczą się też zadania, które już są na koncie
    if (!more || tour.get() || localStorage.getItem(EXPLAINED)) return
    localStorage.setItem(EXPLAINED, 'tak')
    getPermissionsAsync().then(({ granted }) => { if (!granted) router.push('/alerts') })
  }, [ready, tasks.length])

  const open = useEffectEvent((id: string) => {
    const task = taskOf({ tasks, people }, id)
    if (task) showTask(task)
    else if (id.endsWith('#osoba') || id.endsWith('#grupa')) router.dismissTo('/people') // zwykłe przejście położyłoby drugą kopię zakładek na otwartym arkuszu
  })
  useEffect(() => {
    if (!tapped || !ready) return
    clearLastNotificationResponse()
    open(tapped.notification.request.identifier)
  }, [tapped, ready])

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false, statusBarStyle: 'light' }} screenLayout={android ? Grip : undefined}>
        <Stack.Protected guard={ready} redirectTo={naming ? 'nick' : 'welcome'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task/[id]" options={({ route }) => ({ ...(isDim(route) ? over : sheet), sheetAllowedDetents: [0.44, 1] })} />
          <Stack.Screen name="past/[id]" options={({ route }) => ({ ...(isDim(route) ? over : sheet), sheetAllowedDetents: [0.44] })} />
          <Stack.Screen name="add" options={{ ...sheet, headerShown, sheetAllowedDetents: [0.5, 1] }} />
          <Stack.Screen name="shop" options={{ ...sheet, headerShown, sheetAllowedDetents: [0.5, 1] }} />
          <Stack.Screen name="contact" options={{ ...over, headerShown, sheetAllowedDetents: [0.65, 1] }} />
          <Stack.Screen name="group" options={{ ...over, headerShown, sheetAllowedDetents: [0.65, 1] }} />
          <Stack.Screen name="alerts" options={fitted} />
          <Stack.Screen name="tour" options={fitted} />
        </Stack.Protected>
        <Stack.Protected guard={naming}>
          <Stack.Screen name="nick" />
        </Stack.Protected>
        <Stack.Protected guard={!ready && !naming}>
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" options={{ ...over, sheetAllowedDetents: [1] }} />
        </Stack.Protected>
        <Stack.Screen name="privacy" options={{ ...over, headerShown, sheetAllowedDetents: [1] }} />
        <Stack.Screen name="licenses" options={{ ...over, headerShown, sheetAllowedDetents: [1] }} />
      </Stack>
      <Done />
      {ready && <News />}
      <Dialog />
    </ThemeProvider>
  )
}
/** Kreska na górze arkusza, którą iPhone rysuje sam, i tło, bo przewijana strona nie umie na Androidzie narysować przejścia kolorów. */
const Grip = ({ children, options }: { children: ReactElement; options: { presentation?: string; sheetAllowedDetents?: unknown } }) => options.presentation !== 'formSheet' ? children : (
  <>{options.sheetAllowedDetents !== 'fitToContents' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.screen]} />}{children}<View pointerEvents="none" style={d.grip} /></>
)
const isDim = (route: { params?: object }) => (route.params as { dim?: string } | undefined)?.dim === 'yes'

/** Pilnuje, gdzie jest użytkownik, a po zamknięciu arkusza wraca do zakładki, z której apka przeszła na mapę. */
function useTabReturn() {
  const path = usePathname(), sheetOpen = useSegments()[0] !== '(tabs)'
  useEffect(() => {
    const closed = here.sheet && !sheetOpen
    here.sheet = sheetOpen
    if (sheetOpen) return
    here.map = path === '/'
    if (closed && here.map && here.back) router.back()
    here.back = false
  }, [path, sheetOpen])
}

/** Wielkie "Zadanie wykonane" jak po misji. */
function Done() {
  const task = done.use()
  const fade = useAnimatedValue(0)
  useEffect(() => {
    if (!task) return
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    AccessibilityInfo.announceForAccessibility([tr('Zadanie wykonane'), task.name ? `${task.name} ${tr('to docenia')}` : task.title, task.level && `${tr('Nowy poziom:')} ${task.level}`].filter(Boolean).join('. '))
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
      <Txt allowFontScaling={false} style={d.title}>{tr('Zadanie wykonane')}</Txt>
      <View style={s.inline}><Txt>{task.name ? `${task.name} ${tr('to docenia')}` : task.title}</Txt>{task.name && <Symbol name="heart.fill" />}</View>
      {task.level && <Txt allowFontScaling={false} style={d.level}>{tr('Nowy poziom:')} {task.level}</Txt>}
    </Animated.View>
  )
}

const d = StyleSheet.create({
  grip: { position: 'absolute', top: 6, alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.35)' },
  banner: { position: 'absolute', top: '26%', left: 0, right: 0, paddingVertical: 16, alignItems: 'center', backgroundImage: 'linear-gradient(90deg, rgba(23,23,36,0) 0%, rgba(23,23,36,.95) 25%, rgba(23,23,36,.95) 75%, rgba(23,23,36,0) 100%)' },
  title: { fontFamily: F.show, fontSize: 48, lineHeight: 52, color: C.pink },
  level: { marginTop: 4, fontFamily: F.show, fontSize: 24, lineHeight: 28, color: '#fff' },
})
