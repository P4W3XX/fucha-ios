import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { account, googleSignIn, signIn, signUp } from '../cloud'
import { tr } from '../lang'
import { myInitials, profileOf, type Profile } from '../logic'
import { FacePicker, ProfileFields } from '../ProfileParts'
import { StartCard } from '../StartCard'
import { useApp } from '../store'
import { C, Field, s, Section, Txt, useSettled } from '../ui'

/** Nowe konto albo logowanie. Po zalogowaniu znika samo, bo _layout pokazuje wtedy mapę. */
export default function Login() {
  const state = useApp()
  const { old } = useLocalSearchParams<{ old?: 'yes' }>()
  const [isNew, setNew] = useState(old !== 'yes')
  const [profile, setProfile] = useState(() => profileOf(state)) // z danych wpisanych jeszcze bez konta
  const change = (part: Partial<Profile>) => setProfile((now) => ({ ...now, ...part }))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [running, setRunning] = useState(false)
  const busy = !!account.use() || running // konto już jest, ale jego dane dopiero się pobierają
  const [problem, setProblem] = useState<string>()
  const run = async (job: () => Promise<string | undefined>) => {
    setRunning(true)
    setProblem(undefined)
    setProblem(await job())
    setRunning(false)
  }
  const ready = email.includes('@') && (isNew ? profile.nick.length >= 3 && password.length >= 8 : !!password)
  const send = useSettled(() => { if (ready && !busy) run(() => (isNew ? signUp(email.trim(), password, profile) : signIn(email.trim(), password))) })
  const moving = state.tasks.length + state.people.length > 0 && tr('Zadania i osoby z tego telefonu przejdą na konto.')
  return (
    <StartCard sign={isNew ? profile.emoji || myInitials(profile) : 'GF'} title={isNew ? tr('Nowe konto') : tr('Zaloguj się')} problem={problem} busy={busy} ready={ready} button={isNew ? tr('Załóż konto') : tr('Zaloguj się')}
      link={{ title: tr('Prywatność'), run: () => router.push('/privacy') }} onSend={send}>
      {/* Google wymaga swojego znaku w oryginalnych kolorach. */}
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => run(googleSignIn)} style={({ pressed }) => [s.button, l.google, pressed && s.pressed, busy && s.off]}>
        <Image source={require('../../assets/logo/google.png')} style={l.logo} />
        <Txt style={[s.bold, l.googleText]}>{tr('Kontynuuj z Google')}</Txt>
      </Pressable>
      <Txt style={[s.sub, l.or]}>{tr('albo e-mail i hasło')}</Txt>
      <Section>
        <View accessibilityRole="radiogroup" accessibilityLabel={tr('Nowe konto czy logowanie')} style={s.segments}>
          {[true, false].map((value) => (
            <Pressable key={String(value)} accessibilityRole="radio" accessibilityState={{ checked: isNew === value }} onPress={() => { setNew(value); setProblem(undefined) }} style={[s.segment, isNew === value && s.segmentOn]}>
              <Txt numberOfLines={1} style={[s.bold, s.segmentText, isNew === value && { color: C.onPink }]}>{value ? tr('Nowe konto') : tr('Mam już konto')}</Txt>
            </Pressable>
          ))}
        </View>
      </Section>
      <Section footer={[isNew && tr('Po nicku znajdą Cię znajomi. Hasło: co najmniej 8 znaków.'), moving].filter(Boolean).join(' ') || undefined}>
        {isNew && <ProfileFields profile={profile} change={change} />}
        <Field label={tr('E-mail')} value={email} keyboardType="email-address" autoComplete="username" autoCapitalize="none" maxLength={200} onChangeText={setEmail} />
        <Field key={String(isNew)} label={tr('Hasło')} secureTextEntry value={password} autoComplete={isNew ? 'new-password' : 'current-password'} autoCapitalize="none" maxLength={72} returnKeyType="go" onChangeText={setPassword} onSubmitEditing={send} />
      </Section>
      {isNew && <FacePicker small profile={profile} onPick={(emoji) => change({ emoji })} />}
    </StartCard>
  )
}

const l = StyleSheet.create({
  google: { gap: 12, backgroundColor: '#fff' },
  googleText: { color: '#1f1f1f' },
  logo: { width: 20, height: 20 },
  or: { textAlign: 'center', paddingVertical: 10 },
})
