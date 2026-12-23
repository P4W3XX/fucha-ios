import { Form, Host, Picker, Section, Text } from '@expo/ui/swift-ui'
import { labelsHidden, listRowBackground, pickerStyle, scrollContentBackground, scrollDismissesKeyboard, tag, textContentType, textInputAutocapitalization } from '@expo/ui/swift-ui/modifiers'
import { router, Stack } from 'expo-router'
import { useState } from 'react'
import { Field } from '../form'
import { newId, RELATIONS, type Relation } from '../logic'
import { update } from '../store'
import { C } from '../ui'

export default function AddPerson() {
  const [name, setName] = useState('')
  const [relation, setRelation] = useState<Relation>('friend')
  const add = () => {
    update((state) => ({ ...state, people: [...state.people, { id: newId(), name: name.trim(), relation, hearts: 0 }] }))
    router.back()
  }
  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Anuluj" onPress={() => router.back()} />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button tintColor={C.pink} style={{ fontWeight: '600' }} accessibilityLabel="Dodaj osobę" disabled={!name.trim()} onPress={add}>Dodaj</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Host style={{ flex: 1 }} colorScheme="dark" seedColor={C.pink}>
        <Form modifiers={[scrollContentBackground('hidden'), scrollDismissesKeyboard('interactively')]}>
          <Section footer={<Text>Ta osoba nie potrzebuje apki. Zadanie wyślesz jej zwykłą wiadomością.</Text>} modifiers={[listRowBackground(C.card)]}>
            <Field autoFocus label="Imię, np. Mama" value={name} maxLength={30} onChange={setName} modifiers={[textContentType('givenName'), textInputAutocapitalization('words')]} />
          </Section>
          <Section title="Kto to?" footer={<Text>Druga połówka i rodzina zbierają serduszka za zadania.</Text>} modifiers={[listRowBackground(C.card)]}>
            <Picker label="Kto to?" selection={relation} onSelectionChange={setRelation} modifiers={[pickerStyle('inline'), labelsHidden()]}>
              {(Object.keys(RELATIONS) as Relation[]).map((value) => <Text key={value} modifiers={[tag(value)]}>{RELATIONS[value]}</Text>)}
            </Picker>
          </Section>
        </Form>
      </Host>
    </>
  )
}
