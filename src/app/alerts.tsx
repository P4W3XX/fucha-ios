import { router } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { allowReminders } from '../notify'
import { Button, s, Symbol } from '../ui'

/** Po co są powiadomienia. Najpierw to, bo systemowe pytanie iPhone pokazuje tylko raz. */
export default function Alerts() {
  return (
    <View style={a.sheet}>
      <Symbol name="bell.badge.fill" size={44} />
      <Text accessibilityRole="header" style={s.title}>Nie przegap zadania</Text>
      <Text style={[s.body, a.text]}>Bez powiadomień Grand Favor nie da Ci znać, gdy przyjdzie pora na zadanie.</Text>
      <View style={[s.card, a.reasons]}>
        <View style={a.reason}><Symbol name="location.fill" size={22} /><Text style={[s.body, a.grow]}>Gdy będziesz blisko miejsca zadania albo sklepu z listy</Text></View>
        <View style={a.reason}><Symbol name="clock.fill" size={22} /><Text style={[s.body, a.grow]}>O godzinie ustawionej w zadaniu</Text></View>
      </View>
      <Button main wide title="Włącz powiadomienia" icon="bell.fill" style={a.wide} onPress={async () => { await allowReminders(true); router.back() }} />
      <Button wide title="Nie teraz" style={a.wide} onPress={router.back} />
    </View>
  )
}

const a = StyleSheet.create({
  sheet: { padding: 24, paddingTop: 40, gap: 12, alignItems: 'center' },
  text: { textAlign: 'center', lineHeight: 24 },
  reasons: { alignSelf: 'stretch', padding: 16, gap: 16, marginVertical: 8 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1 },
  wide: { alignSelf: 'stretch' },
})
