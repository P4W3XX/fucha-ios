import { Button, Grid, Host, Text } from '@expo/ui/swift-ui'
import { accessibilityAddTraits, accessibilityLabel, background, buttonStyle, clipShape, font, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers'
import * as Haptics from 'expo-haptics'
import { router, Stack } from 'expo-router'
import { myInitials, profileOf } from '../logic'
import { saveProfile, useApp } from '../store'
import { C, HEAD } from '../ui'

const INITIALS = '' // tak zapisuje się brak emoji
const ICONS = [
  [INITIALS, '😎', '🤠', '🥷', '👑', '👽'], ['🔥', '💎', '💸', '🌴', '🌹', '⚡️'],
  ['🏎️', '🏍️', '🚁', '🛥️', '🎮', '🎧'], ['🐊', '🦩', '🐺', '🐱', '🐶', '🦈'],
]

/** Wybór ikonki. Panel nie zasłania góry strony konta, więc zmianę widać od razu. */
export default function IconPicker() {
  const profile = profileOf(useApp())
  const letters = myInitials(profile)
  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="checkmark" tintColor={C.pink} accessibilityLabel="Gotowe" onPress={() => router.back()} />
      </Stack.Toolbar>
      <Host style={{ flex: 1 }} colorScheme="dark" seedColor={C.pink}>
        <Grid horizontalSpacing={10} verticalSpacing={10} modifiers={[frame({ maxWidth: 1000, maxHeight: 1000 })]}>
          {ICONS.map((line) => (
            <Grid.Row key={line[1]}>
              {line.map((emoji) => {
                const on = profile.emoji === emoji
                return (
                  <Button key={emoji} onPress={() => { Haptics.selectionAsync(); saveProfile({ emoji }) }}
                    modifiers={[buttonStyle('plain'), accessibilityLabel(emoji || `Inicjały ${letters}`), ...(on ? [accessibilityAddTraits(['isSelected'])] : [])]}>
                    <Text modifiers={[font({ family: HEAD, size: 28 }), foregroundStyle(on ? C.onPink : C.text), frame({ width: 52, height: 52 }), background(on ? C.pink : C.card), clipShape('circle')]}>{emoji || letters}</Text>
                  </Button>
                )
              })}
            </Grid.Row>
          ))}
        </Grid>
      </Host>
    </>
  )
}
