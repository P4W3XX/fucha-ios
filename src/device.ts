import { CryptoDigestAlgorithm, digest, getRandomValues, randomUUID } from 'expo-crypto'
import 'expo-sqlite/localStorage/install'
import { Settings } from 'react-native'

// To, co przeglądarka ma sama, a na telefonie trzeba dołożyć.
Object.assign(navigator, { languages: process.env.EXPO_OS === 'android' ? [Intl.DateTimeFormat().resolvedOptions().locale] : Settings.get('AppleLanguages') ?? [] })
// Bez tego Supabase losowałby klucz logowania zwykłym Math.random i wysyłał go bez skrótu.
globalThis.crypto ??= { getRandomValues, randomUUID, subtle: { digest: (_: string, data: BufferSource) => digest(CryptoDigestAlgorithm.SHA256, data) } } as unknown as Crypto
