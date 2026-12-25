import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { tr } from '../../lang'
import { dayText } from '../../logic'
import { useApp } from '../../store'
import { Facts, Fan, Gone, Head, hour } from '../../TaskParts'
import { s, taskBadge } from '../../ui'

/** Wykonane zadanie z historii. */
export default function PastSheet() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const state = useApp()
  const current = state.history?.find((one) => one.id === id)
  const [past, setPast] = useState(current) // po wyczyszczeniu historii na innym telefonie zostaje ostatnie znane
  if (current && current !== past) setPast(current)
  if (!past) return <Gone />
  const name = (id?: string | null) => state.people.find((p) => p.id === id)?.name
  const fan = name(past.fan), doer = name(past.doer)
  return (
    <View collapsable={false} style={[s.mission, s.grow]}>{/* jak w karcie zadania, żeby lista nie weszła pod nagłówek */}
      <Head sign={taskBadge(past, state).text} group={!!past.group} title={past.title} />
      <ScrollView nestedScrollEnabled indicatorStyle="white" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
        {fan && <Fan done name={fan} />}
        <Facts rows={[[tr('Wykonane'), `${dayText(past.doneAt)}, ${hour(past.doneAt)}`], [tr('Kto zlecił'), name(past.from)], [tr('Grupa'), past.group?.name], [tr('Kto zrobił'), (doer || past.group) && (doer ?? past.by ?? tr('Ty'))]]} />
      </ScrollView>
    </View>
  )
}
