import { router } from 'expo-router'
import { tr } from '../../../lang'
import { useApp } from '../../../store'
import { TaskRow } from '../../../TaskParts'
import { addTask, Button, Empty, Page, ScreenHead, Section } from '../../../ui'

export default function Tasks() {
  const { tasks, groups = [] } = useApp()
  const mine = tasks.filter((t) => !t.doer && !t.group), others = tasks.filter((t) => t.doer)
  return (
    <Page head={<ScreenHead title={tr('Zadania')} action={{ icon: 'clock.arrow.circlepath', label: tr('Historia misji'), onPress: () => router.push('/tasks/history') }} />}>
      {!tasks.length && (
        <Empty icon="checkmark.seal.fill" title={tr('Czysto')} text={tr('Dodaj zwykłe zadanie, listę albo cel do uzbierania.')}>
          <Button main title={tr('Dodaj zadanie')} icon="plus" onPress={() => addTask()} />
        </Empty>
      )}
      {mine.length > 0 && <Section title={tr('Twoje')}>{mine.map((task) => <TaskRow key={task.id} task={task} />)}</Section>}
      {groups.map(({ id, name }) => { const shared = tasks.filter((t) => t.group?.id === id); return shared.length > 0 && <Section key={id} title={name}>{shared.map((task) => <TaskRow key={task.id} task={task} />)}</Section> })}
      {others.length > 0 && <Section title={tr('Zlecone znajomym')}>{others.map((task) => <TaskRow key={task.id} task={task} />)}</Section>}
    </Page>
  )
}
