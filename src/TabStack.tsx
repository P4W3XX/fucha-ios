import { Stack } from 'expo-router'
import { C, F } from './ui'

/** Stos ekranów zakładki z dużym tytułem, który chowa się przy przewijaniu. */
export const TabStack = () => (
  <Stack screenOptions={{
    headerLargeTitleEnabled: true, headerTintColor: C.text, headerBackButtonDisplayMode: 'minimal',
    headerLargeTitleStyle: { fontFamily: F.head, fontSize: 44, color: C.text }, headerTitleStyle: { fontFamily: F.head, fontSize: 24, color: C.text },
  }} />
)
