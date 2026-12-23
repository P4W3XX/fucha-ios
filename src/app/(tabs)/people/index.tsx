import { Button, Form, Host, HStack, Image, Menu, RNHostView, Section, Spacer, SwipeActions, Text, VStack } from '@expo/ui/swift-ui'
import { accessibilityElement, accessibilityLabel, alignmentGuide, buttonStyle, contentShape, font, foregroundStyle, frame, listRowBackground, listSectionSpacing, monospacedDigit, scrollContentBackground, shapes, tint } from '@expo/ui/swift-ui/modifiers'
import { router, Stack } from 'expo-router'
import { Alert } from 'react-native'
import { Face } from '../../../form'
import { fullName, initials, profileOf, RELATIONS, removePerson, type Person } from '../../../logic'
import { update, useApp } from '../../../store'
import { addTask, C, Empty, myBadge, s, Button as GlassButton } from '../../../ui'

const row = listRowBackground(C.cardDusk)
const dim = [font({ textStyle: 'subheadline' }), foregroundStyle(C.dim)]
const addContact = () => router.push('/contact')

export default function People() {
  const state = useApp()
  const { people } = state
  const profile = profileOf(state)
  const askRemove = (person: Person) => {
    const count = state.tasks.filter((t) => t.doer === person.id).length
    Alert.alert(`Usunąć kontakt „${person.name}”?`, count ? `Zlecone zadania też znikną (${count}).` : undefined, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => update((state) => removePerson(state, person.id)) },
    ])
  }
  return (
    <>
      {/* Lista musi być pierwsza i bez opakowania, inaczej duży tytuł nie chowa się przy przewijaniu. */}
      <Host style={[s.dusk, { flex: 1 }]} colorScheme="dark" seedColor={C.pink}>
        <Form modifiers={[scrollContentBackground('hidden'), listSectionSpacing('compact')]}>
          <Section modifiers={[row]}>
            <Button onPress={() => router.push('/people/account')} modifiers={[buttonStyle('plain'), accessibilityLabel(['Twój profil', fullName(profile)].filter(Boolean).join(', '))]}>
              <HStack spacing={16} modifiers={[contentShape(shapes.rectangle())]}>
                <Face text={myBadge(state)} size={56} />
                <VStack alignment="leading" spacing={2}>
                  <Text>{fullName(profile) || 'Twój profil'}</Text>
                  <Text modifiers={dim}>{profile.nick ? `@${profile.nick}` : 'Dodaj nick, imię i ikonkę'}</Text>
                </VStack>
                <Spacer />
                <Image systemName="chevron.right" size={14} color={C.dim} />
              </HStack>
            </Button>
          </Section>

          {people.length > 0 && (
            <Section modifiers={[row]} footer={<Text>Przesuń w prawo, żeby zlecić zadanie, a w lewo, żeby usunąć.</Text>}>
              {people.map((person) => (
                <SwipeActions key={person.id}>
                  <HStack spacing={16} modifiers={[alignmentGuide('listRowSeparatorLeading', 56)]}>
                    <Face text={initials(person.name)} />
                    <VStack alignment="leading" spacing={2}>
                      <Text>{person.name}</Text>
                      <Text modifiers={dim}>{RELATIONS[person.relation]}</Text>
                    </VStack>
                    <Spacer />
                    {person.relation !== 'friend' && (
                      <HStack spacing={6} modifiers={[accessibilityElement('ignore'), accessibilityLabel(`Serduszka: ${person.hearts}`)]}>
                        <Image systemName="heart.fill" size={17} color={C.pink} />
                        <Text modifiers={[font({ textStyle: 'body', weight: 'semibold' }), monospacedDigit()]}>{String(person.hearts)}</Text>
                      </HStack>
                    )}
                    <Menu modifiers={[accessibilityLabel(`Opcje: ${person.name}`)]}
                      label={<Image systemName="ellipsis" modifiers={[foregroundStyle(C.dim), frame({ width: 44, height: 44 })]} />}>
                      <Button label="Zleć zadanie" systemImage="mappin.and.ellipse" onPress={() => addTask(person.id)} />
                      <Button label="Usuń kontakt" systemImage="trash" role="destructive" onPress={() => askRemove(person)} />
                    </Menu>
                  </HStack>
                  <SwipeActions.Actions edge="leading">
                    <Button label="Zleć zadanie" systemImage="mappin.and.ellipse" onPress={() => addTask(person.id)} modifiers={[tint(C.pink)]} />
                  </SwipeActions.Actions>
                  <SwipeActions.Actions edge="trailing">
                    {/* Bez role="destructive", bo wtedy wiersz znika jeszcze przed potwierdzeniem. */}
                    <Button label="Usuń" systemImage="trash" onPress={() => askRemove(person)} modifiers={[tint('#ff453a')]} />
                  </SwipeActions.Actions>
                </SwipeActions>
              ))}
            </Section>
          )}

          {!people.length && (
            <Section modifiers={[listRowBackground('transparent')]}>
              <RNHostView matchContents={{ vertical: true }}>
                <Empty icon="person.2.fill" title="Pusto" text="Dodaj kogoś, komu zlecisz zadanie albo kto je doceni.">
                  <GlassButton main title="Dodaj osobę" icon="plus" onPress={addContact} />
                </Empty>
              </RNHostView>
            </Section>
          )}
        </Form>
      </Host>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="person.badge.plus" accessibilityLabel="Dodaj osobę" onPress={addContact} />
      </Stack.Toolbar>
    </>
  )
}
