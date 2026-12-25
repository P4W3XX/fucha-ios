import { FlatList, StyleSheet } from 'react-native'
import { tr } from '../lang'
import LICENSES from '../licenses.json'
import { C, s, SheetClose, Txt, usePad } from '../ui'

const LINES = LICENSES.flatMap(({ names, text }) => [{ names, line: '' }, ...text.map((line) => ({ names: '', line }))])

/** Autorzy bibliotek, mapy i czcionek wymagają, żeby ich licencje były w apce. Tekst robi `npm run licenses`. */
export default function Licenses() {
  return (
    <>
      <SheetClose title={tr('Licencje')} />
      <FlatList nestedScrollEnabled data={LINES} keyExtractor={(_, i) => String(i)} indicatorStyle="white" contentInsetAdjustmentBehavior="automatic" style={s.screen} contentContainerStyle={[l.list, usePad(false)]}
        renderItem={({ item: { names, line } }) => (names ? <Txt accessibilityRole="header" style={[s.bold, l.names]}>{names}</Txt> : <Txt style={[s.sub, l.line]}>{line}</Txt>)} />
    </>
  )
}

const l = StyleSheet.create({
  list: { paddingHorizontal: 24, paddingBottom: 24 },
  names: { paddingTop: 24, paddingBottom: 8 },
  line: { paddingBottom: 8, color: C.dim },
})
