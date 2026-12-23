import { Button, Form, Host, Section, Text, TextField, Toggle, useNativeState } from '@expo/ui/swift-ui'
import { listRowBackground, scrollContentBackground, scrollDismissesKeyboard, submitLabel, tint } from '@expo/ui/swift-ui/modifiers'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert } from 'react-native'
import { useSettled } from '../form'
import { newId, removeShop, saveShop } from '../logic'
import { reticle, update, useApp } from '../store'
import { C } from '../ui'

/** Nowy sklep do listy zadania `id` albo zmiana sklepu `shop`. */
export default function ShopForm() {
  const { id, shop: shopId } = useLocalSearchParams<{ id: string; shop?: string }>()
  const task = useApp().tasks.find((t) => t.id === id)
  const shop = task?.shops?.find((s) => s.id === shopId)
  const items = task?.items ?? []
  const [name, setName] = useState(shop?.name ?? '')
  const text = useNativeState(name)
  const [chosen, setChosen] = useState(() => (shop ? items.filter((i) => i.shop === shop.id).map((i) => i.id) : []))
  const saving = useRef(false)

  const back = () => router.replace({ pathname: '/task/[id]', params: { id } })
  const save = async () => {
    if (saving.current) return
    saving.current = true
    const at = await reticle.at!()
    update((state) => saveShop(state, id, { id: shop?.id ?? newId(), name: name.trim(), at }, chosen))
    back()
  }
  const submit = useSettled(save)
  const remove = () => Alert.alert(`Usunąć sklep „${shop?.name}”?`, 'Rzeczy zostaną na liście.', [
    { text: 'Anuluj', style: 'cancel' },
    { text: 'Usuń', style: 'destructive', onPress: () => { update((state) => removeShop(state, id, shop!.id)); back() } }])

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Anuluj" onPress={back} />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button tintColor={C.pink} style={{ fontWeight: '600' }} accessibilityLabel="Zapisz sklep" disabled={!name.trim()} onPress={submit}>Zapisz</Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Host style={{ flex: 1 }} colorScheme="dark" seedColor={C.pink}>
        <Form modifiers={[scrollContentBackground('hidden'), scrollDismissesKeyboard('interactively')]}>
          <Section footer={<Text>Przesuń i przybliż mapę, żeby ustawić celownik na sklepie.</Text>} modifiers={[listRowBackground(C.card)]}>
            <TextField text={text} placeholder="Nazwa, np. Piekarnia" maxLength={40} onTextChange={setName} modifiers={[submitLabel('done')]} />
          </Section>
          {items.length > 0 && (
            <Section title="Co tu kupić?" modifiers={[listRowBackground(C.card)]}>
              {items.map((item) => {
                const other = item.shop !== shopId && task?.shops?.find((s) => s.id === item.shop)?.name
                return (
                  <Toggle key={item.id} label={other ? `${item.text} (teraz: ${other})` : item.text} isOn={chosen.includes(item.id)} modifiers={[tint(C.pink)]}
                    onIsOnChange={(on) => setChosen((now) => (on ? [...now, item.id] : now.filter((i) => i !== item.id)))} />
                )
              })}
            </Section>
          )}
          {shop && <Section modifiers={[listRowBackground(C.card)]}><Button role="destructive" label="Usuń sklep" onPress={remove} /></Section>}
        </Form>
      </Host>
    </>
  )
}
