import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { deleteGroup, leaveGroup } from '../../../cloud'
import { tr } from '../../../lang'
import { CREW, initials, type Group, type Member } from '../../../logic'
import { ask, useApp } from '../../../store'
import { TaskRow } from '../../../TaskParts'
import { Action, addTask, Button, C, Empty, Face, Hero, myBadge, Page, s, ScreenHead, Section, Txt } from '../../../ui'

const ROLES = { owner: tr('Zarządza grupą'), member: tr('W grupie'), invited: tr('Czeka na zgodę') }

export default function GroupPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const group = useApp().groups?.find((g) => g.id === id && !g.by)
  const boss = !!group?.members.some((m) => m.me && m.role === 'owner')
  return (
    <Page head={<ScreenHead small title={tr('Grupa')} action={{ icon: 'pencil', hidden: !boss, label: tr('Edytuj grupę i zaproś osoby'), onPress: () => edit(id) }} />}>
      {group ? <Details group={group} boss={boss} /> : <Empty icon="person.2.fill" title={tr('Nie ma tej grupy')} text={tr('Ktoś ją usunął albo nie ma Cię już w niej.')}><Button title={tr('Pokaż znajomych')} onPress={router.back} /></Empty>}
    </Page>
  )
}

const edit = (id: string) => router.push({ pathname: '/group', params: { id } })

function Details({ group: { id, name, members }, boss }: { group: Group; boss: boolean }) {
  const state = useApp()
  const tasks = state.tasks.filter((t) => t.group?.id === id)
  const kick = (m: Member) => ask({ title: m.role === 'invited' ? tr('Cofnąć zaproszenie: {0}?', m.name) : tr('Usunąć z grupy: {0}?', m.name), text: m.role === 'invited' ? undefined : tr('Ta osoba przestanie widzieć wspólne zadania. Zadania, które dodała, zostaną.'), cancel: tr('Anuluj'), choices: [{ label: m.role === 'invited' ? tr('Cofnij') : tr('Usuń'), kind: 'danger', run: () => leaveGroup(id, m.user) }] })
  const others = members.some((m) => !m.me && m.role !== 'invited')
  const leave = () => ask({ title: tr('Opuścić grupę „{0}”?', name), text: others ? tr('Przestaniesz widzieć wspólne zadania. Zadania, które są od Ciebie, zostaną w grupie.') : tr('Nie ma w niej nikogo innego, więc grupa zniknie razem z zadaniami.'), cancel: tr('Anuluj'), choices: [{ label: tr('Opuść'), kind: 'danger', run: () => { router.back(); leaveGroup(id) } }] })
  const remove = () => ask({ title: tr('Usunąć grupę „{0}”?', name), text: tr('Zniknie u wszystkich{0}. Tego nie da się cofnąć.', tasks.length ? tr(' razem ze wspólnymi zadaniami ({0})', tasks.length) : ''), cancel: tr('Anuluj'), choices: [{ label: tr('Usuń'), kind: 'danger', run: () => { router.back(); deleteGroup(id) } }] })
  return (
    <>
      <Hero sign={initials(name)} name={name} />
      <Section title={tr('Wspólne zadania')} footer={tr('Każdy z grupy może je dodawać, zmieniać i kończyć.')}>
        {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
        <Action title={tr('Dodaj zadanie')} icon="plus" onPress={() => addTask(id)} />
      </Section>
      <Section title={tr('Osoby {0}/{1}', members.length, CREW)}>
        {members.map((m) => (
          <View key={m.user} style={[s.row, s.tall, { gap: 16 }]}>
            <Face text={m.me ? myBadge(state) : m.emoji ?? initials(m.name.replace(/^@/, ''))} />
            <View accessible style={s.grow}><Txt numberOfLines={1}>{m.name}</Txt><Txt style={s.sub}>{ROLES[m.role]}</Txt></View>
            {boss && !m.me && <Button title={m.role === 'invited' ? tr('Cofnij zaproszenie: {0}', m.name) : tr('Usuń z grupy: {0}', m.name)} icon="xmark" iconOnly onPress={() => kick(m)} />}
          </View>
        ))}
        {boss && members.length < CREW && <Action title={tr('Zaproś osoby')} icon="person.badge.plus" onPress={() => edit(id)} />}
      </Section>
      <Section>
        <Action title={tr('Opuść grupę')} onPress={leave} />
        {boss && <Action title={tr('Usuń grupę')} color={C.danger} onPress={remove} />}
      </Section>
    </>
  )
}
