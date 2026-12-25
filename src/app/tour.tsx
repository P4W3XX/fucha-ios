import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native'
import { lang, tr } from '../lang'
import { setTour } from '../store'
import { Button, C, HEAD, s, Symbol, Txt, useFoot } from '../ui'

const RATIO = 1206 / 1000
/** Zdjęcia z apki, osobne dla każdego języka, wymiar 1206×1000. Android bierze te z .android w nazwie. */
const PICTURES = lang === 'pl'
  ? [require('../../assets/tour/pl/mapa.webp'), require('../../assets/tour/pl/znajomi.webp'), require('../../assets/tour/pl/grupa.webp'), require('../../assets/tour/pl/zadanie.webp'), require('../../assets/tour/pl/karta.webp'), require('../../assets/tour/pl/sklepy.webp'), require('../../assets/tour/pl/wykonane.webp')]
  : [require('../../assets/tour/en/mapa.webp'), require('../../assets/tour/en/znajomi.webp'), require('../../assets/tour/en/grupa.webp'), require('../../assets/tour/en/zadanie.webp'), require('../../assets/tour/en/karta.webp'), require('../../assets/tour/en/sklepy.webp'), require('../../assets/tour/en/wykonane.webp')]
const STEPS = [
  [tr('Zadania są na mapie'), tr('Każda pinezka to zadanie. Różowa jest ważna, a serduszko oznacza, że ktoś bliski to doceni.')],
  [tr('Dodaj bliskich'), tr('W zakładce „Znajomi” naciśnij ikonkę z plusem i wpisz czyjś nick. Komuś bez konta wyślesz link do zadania.')],
  [tr('Załóż grupę'), tr('W „Znajomych” naciśnij „Nowa grupa” i zaproś do 4 osób. Wspólne zadania każdy może dodawać, zmieniać i kończyć.')],
  [tr('Zleć zadanie'), tr('Naciśnij plus, wpisz tytuł i wybierz, kto ma to zrobić. Dotknij mapy, żeby wskazać miejsce.')],
  [tr('Zrób, co trzeba'), tr('Dotknij pinezki, żeby otworzyć zadanie. Strzałka wyznaczy trasę, a na koniec naciśnij „Zrobione”.')],
  [tr('Podziel zakupy na sklepy'), tr('W zadaniu z listą naciśnij „Dodaj sklep” i wybierz, co tam kupić. Kropki na mapie łączą zadanie z jego sklepami.')],
  [tr('Zbieraj serduszka'), tr('Dostajesz je za zadania dla rodziny i drugiej połówki. Im więcej serduszek, tym wyższy poziom relacji.')],
]

/** Samouczek po założeniu konta. Kroki leżą obok siebie, więc można je też przesuwać palcem. */
export default function Tour() {
  const [step, setStep] = useState(0)
  const [width, setWidth] = useState(0)
  const { height, fontScale } = useWindowDimensions()
  const picture = { width, height: Math.min(width / RATIO, (height * 0.42) / Math.min(fontScale, 1.5)) } // na małym telefonie i przy dużym tekście niższy, żeby zmieściły się przyciski
  const strip = useRef<ScrollViewInstance>(null)
  useEffect(() => () => setTour(false), [])
  const go = (next: number) => strip.current?.scrollTo({ x: next * width, animated: true })
  const last = step === STEPS.length - 1
  return (
    <View collapsable={false} style={s.mission} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <View collapsable={false} />{/* bez tego biblioteka arkuszy bierze listę kroków za cały arkusz i ją przycina */}
      <ScrollView ref={strip} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={({ nativeEvent }) => { if (width) setStep(Math.round(nativeEvent.contentOffset.x / width)) }}>
        {STEPS.map(([title, text], i) => (
          <View key={title} style={{ width }} aria-hidden={i !== step}>
            <Image source={PICTURES[i]} style={picture} />
            <View style={t.text}>
              <Txt accessibilityRole="header" accessibilityLabel={tr('Krok {0} z {1}: ', i + 1, STEPS.length) + title} style={t.title}>{title}</Txt>
              <Txt>{text}</Txt>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[s.strip, t.foot, useFoot()]}>
        <View style={t.bars}>{STEPS.map(([title], i) => <View key={title} style={[t.bar, i <= step && { backgroundColor: C.pink }]} />)}</View>
        <View style={t.buttons}>
          {step > 0 && <Button title={tr('Wstecz')} style={s.grow} onPress={() => go(step - 1)} />}
          <Button main title={last ? tr('Zaczynamy') : tr('Dalej')} style={s.grow} onPress={() => (last ? router.back() : go(step + 1))} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Pomiń samouczek')} onPress={() => router.back()} style={[s.center, t.close]}><Symbol name="xmark" size={16} color="#fff" /></Pressable>
    </View>
  )
}

const t = StyleSheet.create({
  text: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 8 },
  title: { ...HEAD, fontSize: 31, lineHeight: 33, letterSpacing: 0.6, color: '#fff' },
  foot: { gap: 16 },
  bars: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, backgroundColor: 'rgba(255,255,255,.2)' },
  buttons: { flexDirection: 'row', gap: 8 },
  close: { position: 'absolute', top: 12, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(23,23,36,.7)' },
})
