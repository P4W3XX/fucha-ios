import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { tr } from '../lang'
import { newId, removeShop, saveShop } from '../logic'
import { ask, reticle, tell, update, useApp } from '../store'
import { Action, C, Field, Page, Section, SheetButtons, Toggle, useSettled } from '../ui'

/** Nowy sklep do listy zadania `id` albo zmiana sklepu `shop`. */
export default function ShopForm() {
  const { id, shop: shopId, name: seen } = useLocalSearchParams<{ id: string; shop?: string; name?: string }>()
  const task = useApp().tasks.find((t) => t.id === id)
  const shop = task?.shops?.find((s) => s.id === shopId)
  const items = task?.items ?? []
  const [typed, setTyped] = useState(shop?.name)
  const name = typed ?? (seen ?? '').slice(0, 40) // nazwa z mapy, dopóki nie ma własnej
  const [chosen, setChosen] = useState(() => (shop ? items.filter((i) => i.shop === shop.id).map((i) => i.id) : []))
  const saving = useRef(false)
  const back = () => router.replace({ pathname: '/task/[id]', params: { id } })
  const submit = useSettled(async () => {
    if (saving.current) return
    if (!shop && !reticle.near?.()) return tell(tr('Przybliż mapę'), tr('Ustaw celownik na sklepie, żeby było wiadomo, gdzie jechać.'))
    saving.current = true
    const at = await reticle.at!()
    update((state) => saveShop(state, id, { id: shop?.id ?? newId(), name: name.trim(), at }, chosen))
    back()
  })
  const remove = () => shop && ask({ title: tr('Usunąć sklep „{0}”?', shop.name), text: tr('Rzeczy zostaną na liście.'), cancel: tr('Anuluj'), choices: [{ label: tr('Usuń'), kind: 'danger', run: () => { update((state) => removeShop(state, id, shop.id)); back() } }] })
  return (
    <>
      <SheetButtons title={tr('Sklep')} save={tr('Zapisz')} disabled={!name.trim() || !task} onSave={submit} onClose={back} />
      <Page>
        <Section footer={shop ? tr('Przesuń mapę, żeby zmienić miejsce sklepu.') : tr('Dotknij sklepu na mapie albo ustaw na nim celownik, a nazwa wpisze się sama.')}>
          <Field label={tr('Nazwa, np. Piekarnia')} value={name} maxLength={40} onChangeText={setTyped} />
        </Section>
        {items.length > 0 && (
          <Section title={tr('Co tu kupić?')}>
            {items.map((item) => {
              const other = item.shop !== shopId && task?.shops?.find((s) => s.id === item.shop)?.name
              return <Toggle key={item.id} label={other ? tr('{0} (teraz: {1})', item.text, other) : item.text} on={chosen.includes(item.id)} onChange={(on) => setChosen((now) => (on ? [...now, item.id] : now.filter((i) => i !== item.id)))} />
            })}
          </Section>
        )}
        {shop && <Section><Action title={tr('Usuń sklep')} color={C.danger} onPress={remove} /></Section>}
      </Page>
    </>
  )
}
