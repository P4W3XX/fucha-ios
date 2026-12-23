import { HStack, Text, TextField, useNativeState } from '@expo/ui/swift-ui'
import { accessibilityHidden, accessibilityLabel, autocorrectionDisabled, background, clipShape, font, foregroundStyle, frame, keyboardType, submitLabel, textContentType, textInputAutocapitalization } from '@expo/ui/swift-ui/modifiers'
import { useEffect, useEffectEvent, useRef, useState, type ComponentProps } from 'react'
import { cleanNick } from './logic'
import { C, HEAD } from './ui'

type FieldProps = { label: string; value: string; clean?: (text: string) => string; onChange: (text: string) => void }
  & Omit<ComponentProps<typeof TextField>, 'text' | 'onTextChange'>

/** Pole formularza. `clean` poprawia widoczny tekst dopiero po wyjściu z pola, bo w trakcie szybkiego pisania gubiłby litery. */
export function Field({ label, value, clean, onChange, onFocusChange, modifiers = [], ...rest }: FieldProps) {
  const text = useNativeState(value)
  const typed = useRef(value)
  return (
    <TextField text={text} placeholder={label} maxLength={80} {...rest}
      onTextChange={(next) => { typed.current = next; onChange(clean ? clean(next) : next) }}
      onFocusChange={(focused) => { if (clean && !focused) text.set(clean(typed.current)); onFocusChange?.(focused) }}
      modifiers={[accessibilityLabel(label), autocorrectionDisabled(), submitLabel('done'), ...modifiers]} />
  )
}

/** Zapisuje chwilę po dotknięciu, bo iPhone dopiero wtedy kończy poprawiać ostatnie słowo i „paczkę” zapisałoby się jako „paczk”. */
export function useSettled(run: () => void) {
  const [pressed, setPressed] = useState(0)
  const latest = useEffectEvent(run)
  useEffect(() => {
    if (!pressed) return
    const wait = setTimeout(() => latest(), 150)
    return () => clearTimeout(wait)
  }, [pressed])
  return () => setPressed((n) => n + 1)
}

/** Małpa stoi przed polem i nie jest częścią nicku. */
export const NickField = (props: Omit<FieldProps, 'label' | 'clean' | 'modifiers'>) => (
  <HStack spacing={1}>
    <Text modifiers={[foregroundStyle(C.dim), accessibilityHidden()]}>@</Text>
    <Field {...props} label="nick" clean={cleanNick} modifiers={[textContentType('nickname'), keyboardType('twitter'), textInputAutocapitalization('never')]} />
  </HStack>
)

/** To samo różowe kółko co `Badge`, ale do środka systemowych list i formularzy. */
export const Face = ({ text, size = 40 }: { text: string; size?: number }) => (
  <Text modifiers={[font({ family: HEAD, size: size * 0.56 }), foregroundStyle(C.onPink), frame({ width: size, height: size }), background(C.pink), clipShape('circle'), accessibilityHidden()]}>{text}</Text>
)
