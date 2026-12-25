import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable } from 'react-native'
import { account, invite } from '../cloud'
import { tr } from '../lang'
import { newId, type Relation } from '../logic'
import { NickField } from '../ProfileParts'
import { tell, update, useApp } from '../store'
import { C, Field, Page, RelationPicker, s, Section, SheetButtons, Txt, useSettled } from '../ui'

/** Nowa osoba: ktoś z kontem dostaje zaproszenie, a komuś bez konta zadania wysyła się linkiem. */
export default function AddPerson() {
  const { people } = useApp()
  const [name, setName] = useState('')
  const me = account.use()
  const [wantsNick, setWantsNick] = useState(true)
  const byNick = !!me && wantsNick
  const [nick, setNick] = useState('')
  const [busy, setBusy] = useState(false)
  const [relation, setRelation] = useState<Relation>('friend')
  const add = () => {
    update((state) => ({ ...state, people: [...state.people, { id: newId(), name: name.trim(), relation, hearts: 0 }] }))
    router.back()
  }
  const send = async () => {
    const waiting = people.some((p) => p.nick === nick && p.status === 'received') // wtedy baza od razu przyjmuje tamto zaproszenie
    setBusy(true)
    const problem = await invite(nick, relation)
    setBusy(false)
    if (problem) return tell(tr('Nie udało się zaprosić'), problem)
    router.back()
    if (waiting) tell(tr('Jesteście znajomymi'), tr('Zaproszenie od @{0} już tu czekało, więc od razu możecie zlecać sobie zadania.', nick))
    else tell(tr('Zaproszenie wysłane'), tr('Gdy @{0} je przyjmie, zlecisz tej osobie zadanie.', nick))
  }
  const ready = !busy && (byNick ? nick.length >= 3 : !!name.trim())
  const run = useSettled(() => { if (ready) return void (byNick ? send() : add()) })
  return (
    <>
      <SheetButtons title={tr('Nowa osoba')} save={byNick ? tr('Zaproś') : tr('Dodaj')} disabled={!ready} onSave={run} />
      <Page>
        {byNick ? <Section key="nick" footer={tr('Ta osoba musi się zgodzić. Potem zadania pojawiają się u niej od razu.')}>
          <NickField autoFocus value={nick} returnKeyType="send" onChange={setNick} onSubmitEditing={run} />
        </Section> : <Section key="imię" footer={me ? tr('Ta osoba nie potrzebuje konta. Wyślesz jej link, w którym zobaczy i odhaczy tylko swoje zadanie.') : tr('Ta osoba nie potrzebuje konta. Zadanie wyślesz jej zwykłą wiadomością.')}>
          <Field autoFocus label={tr('Imię, np. Mama')} value={name} maxLength={30} autoCapitalize="words" onChangeText={setName} onSubmitEditing={run} />
        </Section>}
        {me && <Pressable accessibilityRole="button" onPress={() => setWantsNick(!wantsNick)} style={{ minHeight: 44, justifyContent: 'center', marginTop: -16, marginBottom: 8, paddingHorizontal: 4 }}><Txt style={[s.bold, { fontSize: 15, color: C.pink }]}>{byNick ? tr('Nie ma konta? Dodaj samo imię') : tr('Ma konto? Zaproś po nicku')}</Txt></Pressable>}
        <RelationPicker value={relation} onPick={setRelation} />
      </Page>
    </>
  )
}
