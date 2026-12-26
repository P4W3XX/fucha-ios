import { router } from 'expo-router'
import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react'
import { AppState, KeyboardAvoidingView, Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native'
import { news, readNews } from './cloud'
import { tr } from './lang'
import { ask, getState, question, type Choice } from './store'
import { C, F, HEAD, Over, s, showTask, Txt } from './ui'

/** Okienko z pytaniem w stylu misji. Leży nad wszystkim, także nad otwartym arkuszem. */
export function Dialog() {
  const asked = question.use()
  const typed = useRef(''), field = useRef<TextInputInstance>(null)
  if (!asked) return null
  const pick = (choice?: Choice) => { const text = typed.current; typed.current = ''; question.set(undefined); if (choice) choice.run(text); else asked.cancelled?.() }
  const { choices } = asked, whole = choices.length > 2
  return (
    <Over onClose={() => pick()} onShow={() => setTimeout(() => field.current?.focus(), 100)}>
      <KeyboardAvoidingView behavior="padding" style={d.back}>
        <Pressable aria-hidden style={StyleSheet.absoluteFill} onPress={() => pick()} />
        <View style={[s.mission, s.edge, d.box]}>
          <View style={d.body}>
            <Txt accessibilityRole="header" style={d.title}>{asked.title}</Txt>
            {asked.text && <Txt>{asked.text}</Txt>}
            {asked.input && <TextInput ref={field} autoFocus={process.env.EXPO_OS !== 'android'} keyboardType="decimal-pad" keyboardAppearance="dark" maxLength={12} accessibilityLabel={asked.input} placeholder={asked.input} placeholderTextColor={C.dim} selectionColor={C.pink} onChangeText={(text) => { typed.current = text }} style={d.input} />}
          </View>
          <View style={[s.strip, d.buttons]}>
            {choices.map((choice) => <DialogButton key={choice.label} label={choice.label} kind={choice.kind} whole={whole} onPress={() => pick(choice)} />)}
            <DialogButton label={asked.cancel} quiet={choices.length > 1} whole={choices.length !== 1} onPress={() => pick()} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Over>
  )
}

const DialogButton = ({ label, kind, quiet, whole, onPress }: { label: string; kind?: Choice['kind']; quiet?: boolean; whole: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [d.button, whole && d.whole, !quiet && { backgroundColor: kind === 'main' ? C.pink : C.cardUp }, pressed && s.pressed]}>
    <Txt style={[s.bold, d.label, { color: kind === 'main' ? C.onPink : kind === 'danger' ? C.danger : quiet ? C.dim : C.soft }]}>{label}</Txt>
  </Pressable>
)

const NEWS = { done: tr('Zadanie wykonane'), refused: tr('Zadanie odrzucone') }
const watchApp = (changed: () => void) => { const watch = AppState.addEventListener('change', changed); return () => watch.remove() }
/** Co zrobili znajomi. O wykonanych i odrzuconych zadaniach mówi okienko, a nowe mają kółko, dopóki ktoś ich nie otworzy. */
export function News() {
  const list = news.use().flatMap(({ kind, ...rest }) => (kind === 'new' ? [] : [{ ...rest, kind }]))
  const some = list.length > 0
  const busy = !!question.use()
  const seen = useSyncExternalStore(watchApp, () => AppState.currentState === 'active') // w schowanej apce okienko oznaczyłoby wieść jako przeczytaną i skasowało powiadomienie
  const show = useEffectEvent(() => {
    const [one] = list
    const alone = list.length === 1
    const task = alone && getState().tasks.find((t) => t.id === one.id)
    ask({
      title: alone ? NEWS[one.kind] : tr('Co nowego'), text: list.map(({ kind, who, title }) => (alone ? `${who}: ${title}` : `${NEWS[kind]}\n${who}: ${title}`)).join('\n\n'), cancel: 'OK',
      choices: list.every((n) => n.kind === 'done') ? [] : [{ label: alone ? tr('Pokaż zadanie') : tr('Pokaż zadania'), kind: 'main', run: () => (task ? showTask(task) : router.dismissTo('/tasks')) }],
    })
    readNews(list.map((n) => n.id))
  })
  useEffect(() => { if (some && !busy && seen) show() }, [some, busy, seen])
  return null
}

const d = StyleSheet.create({
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,.5)' },
  box: { width: '100%', maxWidth: 352 },
  body: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20, gap: 12 },
  title: { ...HEAD, fontSize: 27, lineHeight: 30, letterSpacing: 0.5, color: '#fff' },
  input: { height: 48, borderWidth: 1, borderColor: 'rgba(255,255,255,.4)', backgroundColor: 'rgba(0,0,0,.2)', paddingHorizontal: 16, fontFamily: F.text, fontSize: 19, color: C.soft },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { flexBasis: '40%', flexGrow: 1, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  whole: { flexBasis: '100%' },
  label: { textAlign: 'center' },
})
