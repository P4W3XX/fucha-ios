import { router } from 'expo-router'
import { useRef, type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native'
import { accept, joinGroup, leaveGroup } from '../../../cloud'
import { tr } from '../../../lang'
import { bond, CREW, fullName, initials, profileOf, RELATIONS, removePerson, type Group, type Person, type Relation } from '../../../logic'
import type { SFSymbol } from '../../../look'
import { ask, update, useApp } from '../../../store'
import { Action, addTask, Button, C, Empty, Face, myBadge, Page, personInitials, s, ScreenHead, Section, Symbol, Tap, Txt } from '../../../ui'

const addPerson = () => router.push('/contact')
const openGroup = (id: string) => router.push({ pathname: '/people/group', params: { id } })

export default function People() {
  const state = useApp()
  const profile = profileOf(state)
  const waiting = state.people.filter((p) => p.status), people = state.people.filter((p) => !p.status)
  const groups = state.groups ?? [], calls = groups.filter((g) => g.by), mine = groups.filter((g) => !g.by)
  const crews = mine.length > 0 || (!!state.groups && people.some((p) => p.user)) // grupę zakłada się ze znajomymi, którzy mają konto
  return (
    <Page head={<ScreenHead title={tr('Znajomi')} action={{ icon: 'person.badge.plus', label: tr('Dodaj osobę'), onPress: addPerson }} />}>
      <Section>
        <Row sign={myBadge(state)} size={56} name={fullName(profile) || tr('Twój profil')} text={profile.nick ? `@${profile.nick}` : tr('Dodaj nick, imię i ikonkę')} onPress={() => router.push('/people/account')}><Next /></Row>
      </Section>
      {waiting.length + calls.length > 0 && <Section title={tr('Zaproszenia')}>{calls.map((group) => <GroupCall key={group.id} group={group} />)}{waiting.map((person) => <Invitation key={person.id} person={person} />)}</Section>}
      {crews && <Section title={tr('Grupy')}>
        {mine.map(({ id, name, members }) => <Row key={id} sign={initials(name)} name={name} text={tr('Osoby {0}/{1} · Zadania: {2}', members.length, CREW, state.tasks.filter((t) => t.group?.id === id).length)} onPress={() => openGroup(id)}><Next /></Row>)}
        <Action title={tr('Nowa grupa')} icon="plus" onPress={() => router.push('/group')} />
      </Section>}
      {people.length > 0
        ? <Section title={crews ? tr('Osoby') : undefined}>{people.map((person) => <PersonRow key={person.id} person={person} />)}</Section>
        : !waiting.length && <Empty icon="person.2.fill" title={tr('Pusto')} text={tr('Dodaj kogoś, komu zlecisz zadanie albo kto je doceni.')}><Button main title={tr('Dodaj osobę')} icon="person.badge.plus" onPress={addPerson} /></Empty>}
    </Page>
  )
}

const drop = (person: Person) => update((state) => removePerson(state, person.id))
const Next = () => <Symbol name="chevron.right" size={14} color={C.dim} />

/** Osoba albo grupa na liście. */
const Row = ({ sign, size, name, text, children, onPress }: { sign: string; size?: number; name: string; text: string; children?: ReactNode; onPress?: () => void }) => (
  <Tap style={[s.tall, p.row]} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress}>
    <Face text={sign} size={size} />
    <View style={s.grow}><Txt numberOfLines={1}>{name}</Txt><Txt numberOfLines={2} style={s.sub}>{text}</Txt></View>
    {children}
  </Tap>
)
const Friend = ({ person, text, children }: { person: Person; text: string; children?: ReactNode }) => (
  <Row sign={person.emoji ?? personInitials(person)} name={person.name} text={text} onPress={() => router.push({ pathname: '/people/person', params: { id: person.id } })}>{children}</Row>
)

/** Zaproszenie do grupy. */
function GroupCall({ group: { id, name, by } }: { group: Group }) {
  const no = () => ask({ title: tr('Odrzucić zaproszenie do grupy „{0}”?', name), cancel: tr('Anuluj'), choices: [{ label: tr('Odrzuć'), kind: 'danger', run: () => leaveGroup(id) }] })
  return (
    <View>
      <Row sign={initials(name)} name={name} text={tr('Grupa · {0}', by ?? tr('Ktoś'))} />
      <View style={p.answer}>
        <Button main title={tr('Przyjmij')} style={s.grow} onPress={() => joinGroup(id)} />
        <Button title={tr('Odrzuć zaproszenie: {0}', name)} icon="xmark" iconOnly onPress={no} />
      </View>
    </View>
  )
}

/** Zaproszenie dostane, do przyjęcia, albo wysłane, które czeka na zgodę. */
function Invitation({ person }: { person: Person }) {
  const received = person.status === 'received'
  const yes = () => ask({ title: tr('Kim jest {0}?', person.name), text: tr('Druga połówka i rodzina zbierają serduszka za zadania.'), cancel: tr('Anuluj'), choices: (Object.keys(RELATIONS) as Relation[]).map((relation) => ({ label: RELATIONS[relation], run: () => accept(person.id, relation) })) })
  const no = () => ask({ title: received ? tr('Odrzucić zaproszenie od {0}?', person.name) : tr('Cofnąć zaproszenie dla {0}?', person.name), cancel: tr('Anuluj'), choices: [{ label: received ? tr('Odrzuć') : tr('Cofnij'), kind: 'danger', run: () => drop(person) }] })
  const cross = <Button title={received ? tr('Odrzuć: {0}', person.name) : tr('Cofnij zaproszenie: {0}', person.name)} icon="xmark" iconOnly onPress={no} />
  if (!received) return <View style={p.sent}><View style={s.grow}><Friend person={person} text={tr('Czeka na zgodę')} /></View>{cross}</View>
  return <View><Friend person={person} text={tr('Zaprasza Cię')} /><View style={p.answer}><Button main title={tr('Przyjmij')} style={s.grow} onPress={yes} />{cross}</View></View>
}

const SIDE = 112
/** Odsłaniany bok wiersza. Czytnik ekranu ma to samo pod trzema kropkami. */
const Side = ({ label, icon, back, color, onPress }: { label: string; icon: SFSymbol; back: string; color: string; onPress: () => void }) => (
  <Pressable aria-hidden onPress={onPress} style={[s.center, p.side, { backgroundColor: back }]}><Symbol name={icon} size={22} color={color} /><Txt numberOfLines={1} style={[s.bold, p.sideText, { color }]}>{label}</Txt></Pressable>
)
/** Wiersz to pasek do przesuwania: po lewej zlecenie, na środku osoba, po prawej usunięcie. */
function PersonRow({ person }: { person: Person }) {
  const { tasks } = useApp()
  const width = useWindowDimensions().width - 32
  const strip = useRef<ScrollViewInstance>(null)
  const middle = () => strip.current?.scrollTo({ x: SIDE, animated: true })
  const assign = () => { middle(); addTask(person.id) }
  const remove = () => {
    middle()
    const count = tasks.filter((t) => t.doer === person.id).length
    ask({ title: tr('Usunąć kontakt „{0}”?', person.name), text: count ? tr('Zlecone zadania też znikną ({0}).', count) : undefined, cancel: tr('Anuluj'), choices: [{ label: tr('Usuń'), kind: 'danger', run: () => drop(person) }] })
  }
  return (
    <ScrollView ref={strip} horizontal bounces={false} directionalLockEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: SIDE, y: 0 }} snapToOffsets={[0, SIDE, 2 * SIDE]} decelerationRate="fast" keyboardShouldPersistTaps="handled">
      <Side label={tr('Zleć zadanie')} icon="mappin" back={C.pink} color={C.onPink} onPress={assign} />
      <View style={[p.middle, { width }]}>
        <View style={s.grow}>
          <Friend person={person} text={person.relation === 'friend' ? RELATIONS.friend : `${RELATIONS[person.relation]} · ${bond(person.hearts).name}`}>
            {person.relation !== 'friend' && <View accessible accessibilityLabel={tr('Serduszka: {0}', person.hearts)} style={s.inline}><Symbol name="heart.fill" /><Txt style={s.number}>{person.hearts}</Txt></View>}
          </Friend>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Opcje: {0}', person.name)} style={[s.center, p.more]}
          onPress={() => ask({ title: person.name, cancel: tr('Anuluj'), choices: [{ label: tr('Zleć zadanie'), kind: 'main', run: assign }, { label: tr('Usuń kontakt'), kind: 'danger', run: remove }] })}><Symbol name="ellipsis" size={22} color={C.dim} /></Pressable>
      </View>
      <Side label={tr('Usuń')} icon="trash" back={C.remove} color="#fff" onPress={remove} />
    </ScrollView>
  )
}

const p = StyleSheet.create({
  row: { gap: 16 },
  answer: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  sent: { flexDirection: 'row', alignItems: 'center', paddingRight: 16 },
  middle: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  more: { width: 44, height: 44 },
  side: { width: SIDE, gap: 2 },
  sideText: { fontSize: 13, lineHeight: 18 },
})
