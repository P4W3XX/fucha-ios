import { Stack } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { s } from './ui'

/** Stos ekranów zakładki. Tytuł jest na stronie i przewija się razem z nią, więc zostaje tylko cień pod zegarem. Tło jest tutaj, bo przewijana strona nie umie na Androidzie narysować przejścia kolorów. */
export function TabStack() {
  const { top } = useSafeAreaInsets()
  return <Stack screenOptions={{ headerShown: false }} screenLayout={({ children }) => <View style={s.screen}>{children}<View pointerEvents="none" style={[t.scrim, { height: top + 12 }]} /></View>} />
}

const t = StyleSheet.create({ scrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundImage: 'linear-gradient(180deg, #32323f 0%, #32323f 55%, rgba(50,50,63,0) 100%)' } })
