import { Link, router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { reminderText } from './alerts'
import { locale, tr } from './lang'
import { distance, progress, type Task } from './logic'
import { alerts, ask, useApp } from './store'
import { askDelete, askFinish, Badge, Bar, Button, C, Corner, editTask, Empty, F, HEAD, Rows, s, showTask, Sign, Symbol, taskBadge, Txt } from './ui'

// Kawałki wspólne dla zadania i historii.
export const hour = (time: number) => new Date(time).toLocaleTimeString(locale, { timeStyle: 'short' })

/** Góra okienka: znak osoby albo grupy i tytuł. */
export const Head = ({ sign, group, title }: { sign: string; group?: boolean; title: string }) => (
  <View style={p.head}>
    <View aria-hidden style={p.sign}>
      <View style={[s.fill, s.center, p.face]}><Sign text={sign} size={52} color="#fff" /></View>
      {group && <Corner icon="person.2.fill" style={s.crew} />}
    </View>
    <Txt accessibilityRole="header" style={p.title}>{title}</Txt>
  </View>
)

/** Okienko zadania, którego już nie ma. */
export const Gone = () => (
  <View style={[s.mission, s.grow]}>
    <Empty icon="checkmark.seal.fill" title={tr('Nie ma tego zadania')} text={tr('Jest już zrobione albo usunięte.')}><Button title={tr('Zamknij')} onPress={router.back} /></Empty>
  </View>
)

/** Wiersze z podpisem po lewej i wartością po prawej. Bez wartości wiersza nie ma. */
export const Facts = ({ rows }: { rows: [string, string | false | undefined][] }) => {
  const known = rows.filter((row): row is [string, string] => !!row[1])
  return known.length > 0 && (
    <Rows style={p.facts}>
      {known.map(([name, value]) => (
        <View key={name} accessible accessibilityLabel={`${name}: ${value}`} style={p.fact}>
          <Txt style={p.name}>{name}</Txt>
          <Txt numberOfLines={1} style={[p.name, p.value]}>{value}</Txt>
        </View>
      ))}
    </Rows>
  )
}

export const Fan = ({ name, done }: { name: string; done?: boolean }) => (
  <View accessible style={s.inline}>
    {!done && <Txt style={[s.bold, { color: C.heart }]}>+</Txt>}
    <Symbol name="heart.fill" size={22} color={C.heart} />
    <Txt style={s.shrink}>{name} {done ? tr('to docenia') : tr('to doceni')}</Txt>
  </View>
)

/** Zadanie na liście. Przytrzymane pokazuje menu. */
export function TaskRow({ task }: { task: Task }) {
  const state = useApp()
  const remind = reminderText(alerts.use()[task.id]?.at)
  const facts = [task.fresh && tr('Nowe'), state.people.find((p) => p.id === (task.doer ?? task.from))?.name ?? task.by, progress(task), task.at && distance(state.me, task.at), remind].filter(Boolean).join(' · ')
  // Menu z przytrzymania ma tylko iPhone, więc na Androidzie to samo pokazuje okienko.
  const menu = () => ask({ title: task.title, cancel: tr('Anuluj'), choices: [{ label: tr('Zrobione'), kind: 'main', run: () => askFinish(task) }, ...(task.from ? [] : [{ label: tr('Edytuj zadanie'), run: () => editTask(task) }]), { label: task.from ? tr('Odrzuć zadanie') : tr('Usuń zadanie'), kind: 'danger', run: () => askDelete(task) }] })
  return (
    <Link href={{ pathname: '/task/[id]', params: { id: task.id } }} asChild onPress={(event) => { event.preventDefault(); showTask(task) }}>
      <Link.Trigger>
        {/* Link gubi `style` podany jako funkcja, więc układ jest na View w środku. */}
        <Pressable onLongPress={process.env.EXPO_OS === 'android' ? menu : undefined}>
          {({ pressed }) => (
            <View style={[s.row, s.tall, pressed && s.rowPressed]}>
              <Badge {...taskBadge(task, state)} />
              <View style={s.grow}>
                <Txt>{task.title}</Txt>
                {!!facts && <Txt style={s.sub}>{facts}</Txt>}
                {task.goal && <Bar goal={task.goal} />}
              </View>
            </View>
          )}
        </Pressable>
      </Link.Trigger>
      <Link.Menu>
        <Link.MenuAction icon="checkmark.circle" onPress={() => askFinish(task)}>{tr('Zrobione')}</Link.MenuAction>
        {!task.from && <Link.MenuAction icon="pencil" onPress={() => editTask(task)}>{tr('Edytuj zadanie')}</Link.MenuAction>}
        <Link.MenuAction icon="trash" destructive onPress={() => askDelete(task)}>{task.from ? tr('Odrzuć zadanie') : tr('Usuń zadanie')}</Link.MenuAction>
      </Link.Menu>
    </Link>
  )
}

const p = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 12 },
  sign: { width: 52, height: 52, backgroundColor: '#c65583', borderWidth: 1, borderColor: '#f9b3cd' },
  face: { overflow: 'hidden' },
  title: { ...HEAD, flex: 1, fontSize: 31, lineHeight: 33, letterSpacing: 0.6, color: '#fff' },
  facts: { backgroundColor: 'transparent' },
  fact: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, paddingVertical: 6 },
  name: { fontFamily: F.head, fontSize: 20, lineHeight: 26, letterSpacing: 0.4, textTransform: 'uppercase' },
  value: { flexShrink: 1, color: C.mapPink, textAlign: 'right' },
})
