import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { tr } from '../../../lang'
import { accountName, bond, renamePerson, setRelation, type Person } from '../../../logic'
import { update, useApp } from '../../../store'
import { Button, C, Empty, Field, Hero, Page, personInitials, RelationPicker, s, ScreenHead, Section, Symbol, Txt, useSettled } from '../../../ui'

/** Profil kogoś z listy. Danych z jego konta nie da się zmienić, tylko własną nazwę. */
export default function PersonProfile() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const person = useApp().people.find((p) => p.id === id)
  return (
    <Page head={<ScreenHead small title={tr('Profil')} />}>
      {person ? <Details key={person.id} person={person} /> : <Empty icon="person.2.fill" title={tr('Nie ma tej osoby')} text={tr('Nie ma jej już na Twojej liście.')}><Button title={tr('Pokaż znajomych')} onPress={router.back} /></Empty>}
    </Page>
  )
}

function Details({ person }: { person: Person }) {
  const own = person.user && person.name === accountName(person) ? '' : person.name
  const [name, setName] = useState(own)
  const ready = name.trim() !== own && (!!name.trim() || !!person.user)
  const save = useSettled(() => {
    if (!ready) return // Gotowe na klawiaturze działa też przy wyłączonym przycisku
    setName(name.trim())
    update((state) => renamePerson(state, person.id, name))
  })
  return (
    <>
      <Hero sign={person.emoji ?? personInitials(person)} name={person.name} />
      {person.relation !== 'friend' && !person.status && <Bond hearts={person.hearts} />}
      {person.nick && <Section title={tr('Konto')}>
        {person.real && <Fixed name={tr('Imię i nazwisko')} value={person.real} />}
        <Fixed name={tr('Nick')} value={`@${person.nick}`} />
      </Section>}
      <Section title={tr('Twoja nazwa')} footer={person.user ? tr('Tak ta osoba nazywa się u Ciebie. Ona tego nie zobaczy. Puste pole przywraca nazwę z konta.') : tr('Ta osoba nie ma konta, więc nazywa się tak, jak ją zapiszesz.')}>
        <Field label={person.user ? tr('np. Mama') : tr('Imię, np. Mama')} accessibilityLabel={tr('Twoja nazwa')} value={name} maxLength={30} autoCapitalize="words" onChangeText={setName} onSubmitEditing={save} />
      </Section>
      <Button main title={tr('Zapisz')} disabled={!ready} style={d.save} onPress={save} />
      {/* przy zaproszeniu pyta o to przycisk „Przyjmij” */}
      {person.status !== 'received' && <RelationPicker value={person.relation} onPick={(relation) => update((state) => setRelation(state, person.id, relation))} />}
    </>
  )
}

const Fixed = ({ name, value }: { name: string; value: string }) => <View accessible style={s.row}><Txt style={{ color: C.dim }}>{name}</Txt><Txt style={[s.grow, d.value]}>{value}</Txt></View>

/** Poziom relacji z paskiem jak w GTA 6. Rośnie od serduszek. */
function Bond({ hearts }: { hearts: number }) {
  const { level, name, next, fill } = bond(hearts)
  return (
    <Section title={tr('Relacja')} footer={next ? tr('Do poziomu „{0}” brakuje serduszek: {1}. Dostajesz je za zadania, które ta osoba doceni.', next.name, next.left) : tr('To najwyższy poziom.')}>
      <View style={d.bond}>
        <View style={s.inline}>
          <Txt style={[s.title, s.grow, d.level]}>{name}</Txt>
          <View accessible accessibilityLabel={tr('Serduszka: {0}', hearts)} style={s.inline}><Symbol name="heart.fill" /><Txt style={s.number}>{hearts}</Txt></View>
        </View>
        <View accessible accessibilityLabel={tr('Poziom {0} z {1}', level, fill.length)} style={d.parts}>
          {fill.map((part, n) => <View key={n} style={d.part}><View style={{ height: '100%', width: `${part * 100}%`, backgroundColor: C.pink }} /></View>)}
        </View>
      </View>
    </Section>
  )
}

const d = StyleSheet.create({
  save: { marginBottom: 20 },
  value: { textAlign: 'right' },
  bond: { padding: 16, gap: 12 },
  level: { fontSize: 26, lineHeight: 30 },
  parts: { flexDirection: 'row', gap: 6 },
  part: { flex: 1, height: 12, backgroundColor: 'rgba(255,255,255,.15)' },
})
