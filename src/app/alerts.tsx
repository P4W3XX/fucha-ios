import { router } from 'expo-router'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { tr } from '../lang'
import { allowReminders } from '../notify'
import { Button, Rows, s, Symbol, Txt, useFoot } from '../ui'

const REASONS = [['bell.fill', tr('Gdy ktoś zleci Ci zadanie albo zrobi Twoje')], ['location.fill', tr('Gdy będziesz blisko miejsca zadania albo sklepu z listy')], ['clock.fill', tr('O godzinie ustawionej w zadaniu')]] as const

/** Po co są powiadomienia. Najpierw to, bo systemowe pytanie iPhone pokazuje tylko raz. */
export default function Alerts() {
  const { height } = useWindowDimensions(), insets = useSafeAreaInsets()
  return (
    <View collapsable={false} style={[s.mission, { maxHeight: height - insets.top - insets.bottom }]}>
      <View collapsable={false} />{/* bez tego biblioteka arkuszy bierze przewijaną treść za cały arkusz */}
      <ScrollView indicatorStyle="white" alwaysBounceVertical={false} style={s.shrink} contentContainerStyle={a.body}>
        <Symbol name="bell.badge.fill" size={44} />
        <Txt accessibilityRole="header" style={s.title}>{tr('Nie przegap zadania')}</Txt>
        <Txt>{tr('Grand Favor da Ci znać:')}</Txt>
        <Rows>{REASONS.map(([icon, text]) => <View key={icon} style={s.row}><Symbol name={icon} size={22} /><Txt style={s.grow}>{text}</Txt></View>)}</Rows>
      </ScrollView>
      <View style={[s.strip, a.foot, useFoot()]}>
        <Button main title={tr('Włącz powiadomienia')} icon="bell.fill" onPress={async () => { await allowReminders(true); router.back() }} />
        <Button title={tr('Nie teraz')} onPress={router.back} />
      </View>
    </View>
  )
}

const a = StyleSheet.create({
  body: { padding: 20, paddingTop: 36, gap: 12 },
  foot: { gap: 8 },
})
