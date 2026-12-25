import { useEffect, useRef, type ReactNode } from 'react'
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { tr } from './lang'
import { Button, Face, HEAD, s, Tap, Txt, useKeys } from './ui'

/** Okienko na start, wspólne dla logowania i pierwszego nicku. Wszystko się przewija, więc przycisku nie zasłania klawiatura. link: mały napis pod przyciskiem */
export function StartCard({ sign, title, problem, busy, ready, button, link, onSend, children }: { sign: string; title: string; problem?: string; busy: boolean; ready: boolean; button: string; link: { title: string; run: () => void }; onSend: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets()
  const page = useRef<ScrollViewInstance>(null)
  useEffect(() => { if (problem) page.current?.scrollToEnd() }, [problem]) // na małym telefonie i przy klawiaturze komunikat jest niżej niż ekran
  return (
    <ScrollView ref={page} nestedScrollEnabled indicatorStyle="white" style={[s.mission, s.grow]} contentContainerStyle={[c.page, { paddingBottom: useKeys() }]} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      <View style={[s.inline, c.head]}>
        <Face text={sign} size={52} />
        <Txt accessibilityRole="header" style={c.title}>{title}</Txt>
      </View>
      <View style={c.body}>{children}</View>
      <View style={[s.strip, c.foot, { paddingBottom: insets.bottom + 8 }]}>
        {problem && <Txt accessibilityRole="alert" style={c.problem}>{problem}</Txt>}
        <Button main title={busy ? tr('Chwila…') : button} disabled={busy || !ready} onPress={onSend} />
        <Tap style={s.center} onPress={link.run}><Txt style={[s.sub, s.grow, c.link]}>{link.title}</Txt></Tap>
      </View>
    </ScrollView>
  )
}

const c = StyleSheet.create({
  page: { flexGrow: 1 },
  head: { gap: 12, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 16 },
  title: { ...HEAD, flex: 1, fontSize: 31, lineHeight: 34, letterSpacing: 0.6, color: '#fff' },
  body: { flexGrow: 1, paddingHorizontal: 20 },
  foot: { gap: 4 },
  problem: { color: '#ff9a93', marginBottom: 8 },
  link: { textAlign: 'center' },
})
