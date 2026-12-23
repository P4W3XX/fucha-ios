import { Stack } from 'expo-router'
import { C, HEAD } from './ui'

/** Duży tytuł, który chowa się przy przewijaniu. */
export const bigTitle = { headerLargeTitleEnabled: true, headerTintColor: C.text,
  headerLargeTitleStyle: { fontFamily: HEAD, fontSize: 44, color: C.text }, headerTitleStyle: { fontFamily: HEAD, fontSize: 24, color: C.text } }

export const TabStack = ({ title }: { title: string }) => <Stack screenOptions={{ ...bigTitle, title }} />
