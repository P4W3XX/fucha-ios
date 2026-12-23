import { Camera, Layer, Map, Marker } from '@maplibre/maplibre-react-native'
import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { night } from '../mapStyle'
import { update, useApp } from '../store'
import { Badge, Button, C, HEAD, MapTag } from '../ui'

const PINS = [
  { icon: 'camera.macro', love: true, big: false, title: 'Kup kwiaty', at: [-0.0035, 0.0062] },
  { icon: 'wrench.and.screwdriver.fill', love: false, big: false, title: 'Oddaj wiertarkę', at: [0.0048, 0.0032] },
  { icon: 'fork.knife', love: true, big: true, title: 'Zarezerwuj stolik', at: [-0.0036, -0.0002] },
] as const

const CENTER = [21.0122, 52.2297] // samo tło, gdy nie wiadomo, gdzie jest telefon

/** Pierwsze wejście. */
export default function Welcome() {
  const insets = useSafeAreaInsets()
  const state = useApp()
  const [[lng, lat]] = useState(state.me ?? CENTER) // tło stoi w miejscu, nawet gdy zmieni się lokalizacja
  return (
    <View style={w.root}>
      <Map style={StyleSheet.absoluteFill} mapStyle={night.style} logo={false} compass={false} tintColor={night.ink}
        attributionPosition={{ top: 8, left: 16 }} dragPan={false} touchZoom={false} touchRotate={false} touchPitch={false}>
        <Camera initialViewState={{ center: [lng, lat - 0.0075], zoom: 14.2, pitch: 50, bearing: -18 }} />
        <Layer {...night.buildings} />
        {PINS.map(({ icon, love, big, title, at }) => (
          <Marker key={title} id={title} lngLat={[lng + at[0], lat + at[1]]}>
            <View accessibilityElementsHidden style={w.pin}>
              <Badge text="" icon={icon} love={love} big={big} pin size={44} />
              <MapTag>{title}</MapTag>
            </View>
          </Marker>
        ))}
      </Map>
      <View pointerEvents="none" style={w.fade} />
      <View style={[w.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Text accessibilityRole="header" accessibilityLabel="Grand Favor" maxFontSizeMultiplier={1.2} style={w.title}>{'Grand\nFavor'}</Text>
        <Text style={w.lead}>Zlecaj zadania bliskim i zaznaczaj na mapie, gdzie mają je zrobić.</Text>
        <Button wide main title="Zaczynamy" onPress={() => update((now) => ({ ...now, started: true }))} />
      </View>
    </View>
  )
}

const w = StyleSheet.create({
  root: { flex: 1, backgroundColor: night.water },
  pin: { alignItems: 'center', gap: 6, paddingTop: 10, paddingHorizontal: 10 },
  fade: { ...StyleSheet.absoluteFill, backgroundImage: 'linear-gradient(180deg, rgba(69,43,84,.95) 0%, rgba(147,81,127,.35) 12%, rgba(94,60,105,0) 34%, rgba(69,43,84,.85) 56%, #452b54 74%)' }, // fiolet z ekranu znajomych
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 12 },
  title: { fontFamily: HEAD, fontSize: 116, lineHeight: 98, paddingTop: 32, marginBottom: -8, color: C.text }, // bez zapasu u góry ciasna interlinia ucina litery
  lead: { fontSize: 20, lineHeight: 27, color: C.text, marginBottom: 16 },
})
