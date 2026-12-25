import { View } from 'react-native'
import { clearHistory } from '../../../cloud'
import { tr } from '../../../lang'
import { dayText, type Past } from '../../../logic'
import { ask, useApp } from '../../../store'
import { hour } from '../../../TaskParts'
import { Badge, Empty, Page, s, ScreenHead, Section, showPast, Tap, taskBadge, Txt } from '../../../ui'

/** Wykonane zadania po dniach. Dotknięte pokazuje się na mapie. */
export default function History() {
  const { history = [] } = useApp()
  const days = [...new Set(history.map((past) => dayText(past.doneAt)))]
  const clear = () => ask({ title: tr('Wyczyścić historię?'), text: tr('Zniknie lista wykonanych zadań i ich ślady na mapie. Serduszka zostaną.'), cancel: tr('Anuluj'), choices: [{ label: tr('Wyczyść'), kind: 'danger', run: clearHistory }] })
  return (
    <Page head={<ScreenHead title={tr('Historia')} action={{ icon: 'trash', hidden: !history.length, label: tr('Wyczyść historię'), onPress: clear }} />}>
      {!history.length && <Empty icon="clock.arrow.circlepath" title={tr('Jeszcze nic')} text={tr('Tu trafią wykonane zadania, Twoje i te zlecone znajomym.')} />}
      {days.map((day) => <Section key={day} title={day}>{history.filter((past) => dayText(past.doneAt) === day).map((past) => <PastRow key={past.id} past={past} />)}</Section>)}
    </Page>
  )
}

function PastRow({ past }: { past: Past }) {
  const state = useApp()
  return (
    <Tap style={s.tall} onPress={() => showPast(past)}>
      <Badge {...taskBadge(past, state)} />
      <View style={s.grow}>
        <Txt>{past.title}</Txt>
        <Txt style={s.sub}>{[hour(past.doneAt), past.group?.name, past.by ?? state.people.find((p) => p.id === (past.doer ?? past.from))?.name].filter(Boolean).join(' · ')}</Txt>
      </View>
    </Tap>
  )
}
