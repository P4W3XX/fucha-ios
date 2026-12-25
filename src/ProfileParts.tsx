import { type ReactNode } from 'react'
import { Pressable, StyleSheet, View, type TextInputProps } from 'react-native'
import { tr } from './lang'
import { cleanNick, myInitials, type Profile } from './logic'
import { C, F, FACES, Field, s, Section, Sign, Txt } from './ui'

/** Pole na nick. Od razu wyrzuca znaki, których nick mieć nie może. */
export const NickField = ({ value, onChange, children, ...rest }: { value: string; onChange: (nick: string) => void; children?: ReactNode } & Omit<TextInputProps, 'onChange' | 'children'>) => (
  <View style={s.row}>
    <Txt aria-hidden style={{ color: C.dim }}>@</Txt>
    <Field label={tr('nick')} value={value} autoCapitalize="none" spellCheck={false} autoComplete="off" onChangeText={(text) => onChange(cleanNick(text))} style={p.nick} {...rest} />
    {children}
  </View>
)

type Change = (part: Partial<Profile>) => void
export const FirstName = ({ profile, change }: { profile: Profile; change: Change }) => <Field label={tr('Imię')} value={profile.first} autoComplete="given-name" autoCapitalize="words" onChangeText={(first) => change({ first })} />
export const LastName = ({ profile, change }: { profile: Profile; change: Change }) => <Field label={tr('Nazwisko')} value={profile.last} autoComplete="family-name" autoCapitalize="words" onChangeText={(last) => change({ last })} />

/** Nick, imię i nazwisko, wspólne z zakładaniem konta. */
export const ProfileFields = ({ profile, change }: { profile: Profile; change: Change }) => <>
  <NickField value={profile.nick} onChange={(nick) => change({ nick })} />
  <View style={s.line} />
  <View style={p.names}><View style={s.grow}><FirstName profile={profile} change={change} /></View><View style={p.between} /><View style={s.grow}><LastName profile={profile} change={change} /></View></View>
</>

/** Inicjały albo postać. Zapisuje się w polu emoji, bo wcześniej były tu emoji, a '' to inicjały. small: mniejsze, żeby zmieściły się w okienku */
export const FacePicker = ({ profile, onPick, small }: { profile: Profile; onPick: (emoji: string) => void; small?: boolean }) => (
  <Section title={tr('Ikonka')}>
    <View style={small ? p.small : p.big}>
      {['', ...FACES.map(([id]) => id)].map((face) => {
        const on = profile.emoji === face
        return (
          <View key={face} style={small ? p.smallCell : p.bigCell}>
            <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={FACES.find(([id]) => id === face)?.[1] ?? tr('Inicjały')} onPress={() => onPick(face)} style={[s.center, s.grow, p.face, on && p.on]}>
              <Sign text={face || myInitials(profile)} size={small ? 42 : 54} color={on ? C.onPink : C.text} />
            </Pressable>
          </View>
        )
      })}
    </View>
  </Section>
)

const p = StyleSheet.create({
  nick: { flex: 1, paddingHorizontal: 0, marginLeft: -10, minHeight: 36, fontFamily: F.text },
  names: { flexDirection: 'row' },
  between: { width: 1, backgroundColor: C.line },
  big: { flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
  bigCell: { width: '25%', aspectRatio: 1, padding: 6 },
  small: { flexDirection: 'row', flexWrap: 'wrap', padding: 7 },
  smallCell: { width: '16.66%', aspectRatio: 1, padding: 5 },
  face: { overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.1)' },
  on: { backgroundColor: C.pink, outlineWidth: 3, outlineOffset: 2, outlineColor: C.pink },
})
