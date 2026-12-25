import { reloadAppAsync } from 'expo'
import { router } from 'expo-router'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cloud } from '../cloud'
import { lang, saveLang, tr } from '../lang'
import { night } from '../mapStyle'
import { update } from '../store'
import { Button, F, Glass, MapCredit, MapTag, PinBadge, s, Txt } from '../ui'

const PINS = [
  { icon: 'camera.macro', love: true, big: false, title: tr('Kup kwiaty'), at: ['56%', '13%'] },
  { icon: 'wrench.and.screwdriver.fill', love: false, big: false, title: tr('Oddaj wiertarkę'), at: ['76%', '21%'] },
  { icon: 'fork.knife', love: true, big: true, title: tr('Zarezerwuj stolik'), at: ['38%', '26%'] },
] as const

/** Pierwsze wejście, a z serwerem także każde bez zalogowania. */
export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const size = Math.min(168, Math.max(104, width * 0.32))
  const low = height - 1.64 * size < 570 // nad tytułem mieszczą się wtedy tylko dwie pinezki
  const other = lang === 'pl' ? 'en' : 'pl'
  return (
    <View style={w.root}>
      <Image accessible={false} source={require('../../assets/welcome.jpg')} style={w.map} />
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        {PINS.slice(0, low ? 2 : 3).map(({ title, at: [left, top], ...badge }) => (
          <View key={title} style={[w.pin, { left, top }]}><PinBadge text="" {...badge} size={44} /><MapTag>{title.toUpperCase()}</MapTag></View>
        ))}
      </View>
      <View pointerEvents="none" style={w.fade} />
      <MapCredit still />
      <Glass label={other === 'en' ? 'English' : 'Polski'} style={{ position: 'absolute', right: 16, top: insets.top + 4 }} onPress={() => { saveLang(other); reloadAppAsync() }} />
      <View style={w.bottom}>
        <Txt accessibilityRole="header" accessibilityLabel="Grand Favor" allowFontScaling={false} style={[w.title, { fontSize: size, lineHeight: size * 0.82 }]}>{'Grand\nFavor'}</Txt>
        <View style={[s.mission, s.edge]}>
          <Txt style={w.lead}>{tr('Zlecaj zadania bliskim i zaznaczaj na mapie, gdzie mają je zrobić.')}</Txt>
          <View style={[s.strip, w.buttons, { paddingBottom: insets.bottom + 12 }]}>
            {cloud ? <>
              <Button main title={tr('Załóż konto')} onPress={() => router.push('/login')} />
              <Button title={tr('Mam już konto')} onPress={() => router.push({ pathname: '/login', params: { old: 'yes' } })} />
            </> : <Button main title={tr('Zaczynamy')} onPress={() => update((now) => ({ ...now, started: true }))} />}
          </View>
        </View>
      </View>
    </View>
  )
}

const w = StyleSheet.create({
  root: { flex: 1, backgroundColor: night.water },
  map: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  pin: { position: 'absolute', transform: [{ translateX: '-50%' }], alignItems: 'center', gap: 6, paddingTop: 10, paddingHorizontal: 10 },
  fade: { ...StyleSheet.absoluteFill, backgroundImage: 'linear-gradient(180deg, rgba(69,43,84,.95) 0%, rgba(147,81,127,.35) 12%, rgba(94,60,105,0) 34%, rgba(69,43,84,.85) 56%, #452b54 74%)' }, // zachód słońca z GTA
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 12 },
  title: { fontFamily: F.show, paddingTop: 32, paddingHorizontal: 16, color: '#fff' }, // bez zapasu u góry ciasna interlinia ucina litery
  lead: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20, fontSize: 19, lineHeight: 27 },
  buttons: { gap: 8 },
})
