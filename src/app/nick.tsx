import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { saveNick, signOut } from '../cloud'
import { tr } from '../lang'
import { myInitials, profileOf, type Profile } from '../logic'
import { FacePicker, ProfileFields } from '../ProfileParts'
import { StartCard } from '../StartCard'
import { useApp } from '../store'
import { C, s, Section } from '../ui'

/** Po pierwszym wejściu przez Google brakuje tylko nicku, bo po nim znajdują się znajomi. */
export default function FirstProfile() {
  const insets = useSafeAreaInsets()
  const state = useApp()
  const [profile, setProfile] = useState(() => ({ ...profileOf(state), nick: '' }))
  const change = (part: Partial<Profile>) => setProfile((now) => ({ ...now, ...part }))
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const send = async () => {
    setBusy(true)
    setProblem(undefined)
    setProblem(await saveNick(profile))
    setBusy(false)
  }
  return (
    <View style={[s.grow, { paddingTop: insets.top, backgroundColor: C.dark }]}>
      <StartCard sign={profile.emoji || myInitials(profile)} title={tr('Wybierz nick')} problem={problem} busy={busy} ready={profile.nick.length >= 3} button={tr('Zaczynamy')} link={{ title: tr('Wyloguj się'), run: signOut }} onSend={send}>
        <Section footer={tr('Po nicku znajdą Cię znajomi. Co najmniej 3 znaki.')}><ProfileFields profile={profile} change={change} /></Section>
        <FacePicker small profile={profile} onPick={(emoji) => change({ emoji })} />
      </StartCard>
    </View>
  )
}
