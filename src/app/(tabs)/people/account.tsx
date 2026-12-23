import { Button, Form, Host, Section, Text, VStack } from '@expo/ui/swift-ui'
import { accessibilityHidden, buttonBorderShape, buttonStyle, controlSize, font, foregroundStyle, frame, listRowBackground, listRowInsets, multilineTextAlignment, scrollContentBackground, scrollDismissesKeyboard, textContentType, textInputAutocapitalization } from '@expo/ui/swift-ui/modifiers'
import { router, Stack } from 'expo-router'
import { View } from 'react-native'
import { Face, Field, NickField } from '../../../form'
import { fullName, profileOf } from '../../../logic'
import { saveProfile, useApp } from '../../../store'
import { C, HEAD, myBadge, s } from '../../../ui'

const row = listRowBackground(C.cardDusk)
const pickIcon = () => router.push('/icon')

/** Własny profil. Zapisuje się samo przy każdej zmianie. */
export default function Account() {
  const state = useApp()
  const profile = profileOf(state)

  return (
    <View style={[s.dusk, { flex: 1 }]}>
      <Stack.Screen options={{ title: '', headerLargeTitleEnabled: false, headerBackButtonDisplayMode: 'minimal' }} />
      <Host style={{ flex: 1 }} colorScheme="dark" seedColor={C.pink}>
        <Form modifiers={[scrollContentBackground('hidden'), scrollDismissesKeyboard('interactively')]}>
          <Section modifiers={[listRowBackground('transparent'), listRowInsets({ top: 0, bottom: 0, leading: 0, trailing: 0 })]}>
            <VStack spacing={8} modifiers={[frame({ maxWidth: 1000 })]}>
              <Button onPress={pickIcon} modifiers={[buttonStyle('plain'), accessibilityHidden()]}>
                <Face text={myBadge(state)} size={108} />
              </Button>
              <Text modifiers={[font({ family: HEAD, size: 44 }), foregroundStyle(C.text), multilineTextAlignment('center')]}>{fullName(profile) || 'Twój profil'}</Text>
              <Button label="Zmień ikonkę" onPress={pickIcon} modifiers={[buttonStyle('glass'), buttonBorderShape('capsule'), controlSize('large'), font({ textStyle: 'subheadline', weight: 'semibold' }), foregroundStyle(C.text)]} />
            </VStack>
          </Section>

          <Section modifiers={[row]}>
            <NickField value={profile.nick} onChange={(nick) => saveProfile({ nick })} />
            <Field label="Imię" value={profile.first} onChange={(first) => saveProfile({ first })} modifiers={[textContentType('givenName'), textInputAutocapitalization('words')]} />
            <Field label="Nazwisko" value={profile.last} onChange={(last) => saveProfile({ last })} modifiers={[textContentType('familyName'), textInputAutocapitalization('words')]} />
          </Section>

          <Section modifiers={[row]} footer={<Text>Dane zapisują się same i zostają na tym telefonie.</Text>}>
            <Button label="Prywatność" systemImage="hand.raised.fill" onPress={() => router.push('/privacy')} />
          </Section>
        </Form>
      </Host>
    </View>
  )
}
