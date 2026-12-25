import { StyleSheet, View } from 'react-native'
import { tr } from '../lang'
import { PRIVACY, PRIVACY_DATE } from '../privacy'
import { C, Page, s, SheetClose, Txt } from '../ui'

export default function Privacy() {
  return (
    <>
      <SheetClose title={tr('Prywatność')} />
      <Page>
        {PRIVACY.map(([title, text]) => (
          <View key={title} style={p.part}>
            <Txt accessibilityRole="header" style={s.bold}>{tr(title)}</Txt>
            <Txt selectable style={{ color: C.dim }}>{tr(text)}</Txt>
          </View>
        ))}
        <Txt style={[s.sub, p.part]}>{tr('Obowiązuje od')} {tr(PRIVACY_DATE)}</Txt>
      </Page>
    </>
  )
}

const p = StyleSheet.create({ part: { paddingHorizontal: 8, marginBottom: 20 } })
