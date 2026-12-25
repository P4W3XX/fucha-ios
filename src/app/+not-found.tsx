import { router, useFocusEffect } from 'expo-router'
import { useCallback } from 'react'

/** Link prowadzący donikąd otwiera mapę. Bez tego pliku router pokazuje własną stronę dla programistów. */
export default function NotFound() {
  useFocusEffect(useCallback(() => router.dismissTo('/'), [])) // <Redirect> położyłby na wierzchu drugą kopię zakładek
  return null
}
