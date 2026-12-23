import { router, Stack } from 'expo-router'
import { Fragment } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { PRIVACY, PRIVACY_DATE } from '../privacy'
import { C, s } from '../ui'

export default function Privacy() {
  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="checkmark" tintColor={C.pink} accessibilityLabel="Gotowe" onPress={() => router.back()} />
      </Stack.Toolbar>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={p.page}>
        {PRIVACY.map(([title, text]) => (
          <Fragment key={title}>
            <Text accessibilityRole="header" style={p.title}>{title}</Text>
            <Text style={[s.body, p.text]}>{text}</Text>
          </Fragment>
        ))}
        <Text style={[s.sub, p.title]}>Obowiązuje od {PRIVACY_DATE}</Text>
      </ScrollView>
    </>
  )
}

const p = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 17, fontWeight: '600', color: C.text, marginTop: 24, marginBottom: 4 },
  text: { lineHeight: 24, color: C.dim },
})
