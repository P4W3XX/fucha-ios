import { reloadAppAsync } from 'expo'
import { router } from 'expo-router'
import { useState } from 'react'
import { Image, Linking, Pressable, StyleSheet, View, type ImageRequireSource } from 'react-native'
import { account, cloud, deleteAccount, saveNick, settled, signOut } from '../../../cloud'
import { chosenLang, saveLang, tr } from '../../../lang'
import { fullName, profileOf } from '../../../logic'
import { FacePicker, FirstName, LastName, NickField } from '../../../ProfileParts'
import { ask, maps, saveMaps, saveProfile, useApp, type Maps } from '../../../store'
import { Action, C, Hero, MAPS, myBadge, Page, s, ScreenHead, Section, Select, Symbol, Tap, Txt, useSettled } from '../../../ui'

/** Własny profil. Zapisuje się sam przy każdej zmianie, a nick przyciskiem, bo może być zajęty. */
export default function Account() {
  const state = useApp()
  const profile = profileOf(state)
  const me = account.use()
  const [draft, setDraft] = useState<string>() // wpisany, ale jeszcze niezapisany nick
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const nick = draft ?? profile.nick
  const ready = nick !== profile.nick && nick.length >= 3 && !busy
  const send = useSettled(async () => {
    if (!ready) return // Gotowe na klawiaturze działa też przy wyłączonym przycisku
    setBusy(true)
    const wrong = cloud ? await saveNick({ nick }) : saveProfile({ nick })
    setBusy(false)
    if (wrong) setProblem(wrong)
    else setDraft(undefined)
  })
  const leave = () => ask({ title: tr('Usunąć konto?'), text: tr('Znikną Twoje zadania, znajomi i profil. Tego nie da się cofnąć.'), cancel: tr('Anuluj'), choices: [{ label: tr('Usuń konto'), kind: 'danger', run: () => { deleteAccount() } }] })
  return (
    <Page head={<ScreenHead small title={tr('Profil')} />}>
      <Hero sign={myBadge(state)} name={fullName(profile) || tr('Twój profil')} />
      <Section title={tr('Nick')} footer={tr('Od 3 do 20 znaków. Każdy nick może mieć tylko jedna osoba, bo po nim znajdują się znajomi.')}>
        <NickField value={nick} editable={!busy} onChange={(next) => { setDraft(next); setProblem(undefined) }} onSubmitEditing={send}>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={send} style={({ pressed }) => [s.center, a.save, pressed && s.pressed, !ready && s.off]}><Txt style={[s.bold, a.saveText]}>{busy ? tr('Chwila…') : tr('Zapisz')}</Txt></Pressable>
        </NickField>
        {problem && <Txt accessibilityRole="alert" style={a.problem}>{problem}</Txt>}
      </Section>
      <Section title={tr('Imię i nazwisko')} footer={cloud ? tr('Zapisują się same.') : tr('Zapisują się same i zostają na tym telefonie.')}>
        <FirstName profile={profile} change={saveProfile} />
        <LastName profile={profile} change={saveProfile} />
      </Section>
      <FacePicker profile={profile} onPick={(emoji) => saveProfile({ emoji })} />
      <Section title={tr('Ustawienia')} footer={tr('Zapisują się na tym urządzeniu.')}>
        <Select label={tr('Język')} value={chosenLang} options={[['', tr('Jak w telefonie')], ['en', 'English'], ['pl', 'Polski']]} onChange={(value) => { if (value !== chosenLang) settled().then(() => { saveLang(value); reloadAppAsync() }) }} />
        <Select label={tr('Trasy otwieraj w')} value={maps.use()} options={[['', tr('Zapytaj')], ...(Object.entries(MAPS) as [Maps, string][])]} onChange={saveMaps} />
      </Section>
      <Section title={tr('Twórcy')}>
        <Outside logo={require('../../../../assets/logo/github.png')} title="Paweł Sarzyński" to="github.com/P4W3XX" />
        <Outside logo={require('../../../../assets/logo/tiktok.png')} title="iKlocus" to="tiktok.com/@iklocus" />
      </Section>
      <Section>
        <Outside title={tr('Wesprzyj Grand Favor')} to="buymeacoffee.com/pawexx" />
      </Section>
      <Section>
        <Action title={tr('Jak działa apka')} icon="map.fill" color={C.soft} onPress={() => router.push('/tour')} />
        <Action title={tr('Prywatność')} icon="hand.raised.fill" color={C.soft} onPress={() => router.push('/privacy')} />
        <Action title={tr('Licencje')} icon="doc.text.fill" color={C.soft} onPress={() => router.push('/licenses')} />
      </Section>
      {me && <Section title={tr('Konto')}>
        <View style={s.row}><Txt numberOfLines={1} style={{ color: C.dim }}>{me.email}</Txt></View>
        <Action title={tr('Wyloguj się')} onPress={signOut} />
        <Action title={tr('Usuń konto')} color={C.danger} onPress={leave} />
      </Section>}
    </Page>
  )
}

/** Wiersz z linkiem do strony. Bez logo ma serduszko. */
const Outside = ({ logo, title, to }: { logo?: ImageRequireSource; title: string; to: string }) => (
  <Tap accessibilityRole="link" style={s.tall} onPress={() => Linking.openURL(`https://${to}`)}>
    {logo ? <Image source={logo} style={a.logo} /> : <Symbol name="heart.fill" size={24} />}
    <View style={s.grow}><Txt>{title}</Txt><Txt style={s.sub}>{to}</Txt></View>
    <Symbol name="chevron.right" size={14} color={C.dim} />
  </Tap>
)

const a = StyleSheet.create({
  save: { height: 40, paddingHorizontal: 16, marginRight: -10, backgroundColor: C.pink },
  saveText: { fontSize: 15, color: C.onPink },
  problem: { paddingHorizontal: 16, paddingVertical: 12, color: C.error },
  logo: { width: 24, height: 24, tintColor: C.pink },
})
