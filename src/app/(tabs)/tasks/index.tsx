import { Link } from 'expo-router'
import { Fragment } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { distance, progress, type State, type Task } from '../../../logic'
import { useApp } from '../../../store'
import { addTask, askDelete, askFinish, Badge, Bar, Button, editTask, Empty, s, showTask, taskBadge } from '../../../ui'

export default function Tasks() {
  const state = useApp()
  const mine = state.tasks.filter((t) => !t.doer), others = state.tasks.filter((t) => t.doer)
  return (
    <>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.list}>
        {!state.tasks.length && (
          <Empty icon="checkmark.seal.fill" title="Czysto" text="Dodaj zwykłe zadanie, listę albo cel do uzbierania.">
            <Button main title="Dodaj zadanie" icon="plus" onPress={() => addTask()} />
          </Empty>
        )}
        {mine.length > 0 && <Group title="Twoje" tasks={mine} state={state} />}
        {others.length > 0 && <Group title="Zlecone znajomym" tasks={others} state={state} />}
      </ScrollView>
    </>
  )
}

function Group({ title, tasks, state }: { title: string; tasks: Task[]; state: State }) {
  return (
    <>
      <Text accessibilityRole="header" style={s.section}>{title}</Text>
      <View style={s.card}>
        {tasks.map((task, i) => (
          <Fragment key={task.id}>
            {i > 0 && <View style={s.separator} />}
            <Row task={task} state={state} />
          </Fragment>
        ))}
      </View>
    </>
  )
}

function Row({ task, state }: { task: Task; state: State }) {
  const doer = state.people.find((p) => p.id === task.doer)?.name
  return (
    <Link href={{ pathname: '/task/[id]', params: { id: task.id } }} asChild onPress={(event) => { event.preventDefault(); showTask(task) }}>
      <Link.Trigger>
        {/* Link gubi `style` podany jako funkcja, więc układ jest na View w środku. */}
        <Pressable>
          {({ pressed }) => (
            <View style={[s.row, pressed && s.rowPressed]}>
              <Badge {...taskBadge(task, state)} />
              <View style={s.grow}>
                <Text style={s.body}>{task.title}</Text>
                <Text style={s.sub}>{[doer, progress(task), task.at && distance(state.me, task.at)].filter(Boolean).join(' · ')}</Text>
                {task.goal && <Bar goal={task.goal} />}
              </View>
            </View>
          )}
        </Pressable>
      </Link.Trigger>
      <Link.Menu>
        <Link.MenuAction icon="checkmark.circle" onPress={() => askFinish(task)}>Zrobione</Link.MenuAction>
        <Link.MenuAction icon="pencil" onPress={() => editTask(task)}>Edytuj</Link.MenuAction>
        <Link.MenuAction icon="trash" destructive onPress={() => askDelete(task)}>Usuń</Link.MenuAction>
      </Link.Menu>
    </Link>
  )
}
