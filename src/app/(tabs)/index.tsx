import { Button, Host, Image, VStack } from '@expo/ui/swift-ui'
import { accessibilityLabel, buttonStyle, contentShape, disabled, font, frame, glassEffect, shapes } from '@expo/ui/swift-ui/modifiers'
import { Camera, GeoJSONSource, Images, Layer, Map, Marker, type CameraRef, type MapRef, type PressEvent } from '@maplibre/maplibre-react-native'
import * as Location from 'expo-location'
import { router, useGlobalSearchParams, usePathname } from 'expo-router'
import { Fragment, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Alert, Linking, Image as Picture, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { distance, fit, type LngLat, type Task } from '../../logic'
import { day, NAMES_FROM, night } from '../../mapStyle'
import { poiImages } from '../../poiImages'
import { reticle, update, useApp } from '../../store'
import { Badge, C, MapTag, showTask, Symbol, taskBadge } from '../../ui'

const TOOL = [font({ size: 20, weight: 'semibold' }), frame({ width: 54, height: 54 }), contentShape(shapes.rectangle())] // cały kwadrat reaguje na dotyk
const RING = require('../../../assets/ring.png')
const nameOf = (names: GeoJSON.GeoJsonProperties) => String(names?.['name:pl'] ?? names?.['name:latin'] ?? names?.name)
const POLAND = { center: [19.4, 52] as LngLat, zoom: 5 } // zanim wiadomo, gdzie jest telefon

export default function MapScreen() {
  const insets = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  const look = useColorScheme() === 'dark' ? night : day
  const state = useApp()
  const path = usePathname()
  const { id, shop: shopId, place, at: spot } = useGlobalSearchParams<{ id?: string; shop?: string; place?: string; at?: string }>()
  const aiming = path === '/add' || path === '/shop' // na środku celownik, a nie wybrane zadanie
  const task = path.startsWith('/task/') || aiming ? state.tasks.find((t) => t.id === id) : undefined
  const selected = aiming ? undefined : task
  const [start] = useState(() => { const center = state.me ?? state.tasks.find((t) => t.at)?.at; return center ? { center, zoom: 12.6 } : POLAND })
  const [is3d, setIs3d] = useState(false)
  const [locating, setLocating] = useState(false)
  const [found, setFound] = useState(false)
  const [near, setNear] = useState<GeoJSON.Feature[]>([])
  const looking = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [permission, askPermission] = Location.useForegroundPermissions({ request: true })
  const map = useRef<MapRef>(null)
  const camera = useRef<CameraRef>(null)
  const pitched = useRef(false)
  const dragged = useRef(false)

  // Arkusz zasłania dół ekranu, więc środkiem mapy jest środek tego, co widać nad nim.
  const covered = height * (aiming ? 0.5 : selected ? 0.44 : 0)
  const aim = { x: width / 2, y: (insets.top + height - covered) / 2 }

  // Przechył idzie zawsze, żeby przerwana animacja 2D/3D nie została w połowie.
  const move = async (center: LngLat | null, minZoom = 0, exactZoom?: number) => {
    if (!map.current) return
    const [zoom, current, still] = await Promise.all([map.current.getZoom(), map.current.getCenter(), AccessibilityInfo.isReduceMotionEnabled()])
    camera.current?.easeTo({
      center: center ?? current, zoom: exactZoom ?? Math.max(zoom, minZoom), pitch: pitched.current ? 58 : 0, bearing: pitched.current ? -18 : 0,
      padding: { top: covered ? insets.top : 0, bottom: covered, left: 0, right: 0 }, ...(still && { duration: 0 }),
    })
  }

  useEffect(() => {
    const shops = task?.shops ?? []
    if (selected) {
      const places = [...(selected.at ? [selected.at] : []), ...shops.map((s) => s.at)]
      if (places.length === 1) move(places[0], 14)
      else if (places.length) {
        const all = fit(places, width - 200, height - covered - insets.top - 130) // zapas na podpisy i przyciski po prawej
        move(all.center, 0, all.zoom)
      }
    }
    else if (aiming) move((path === '/shop' ? shops.find((s) => s.id === shopId)?.at : task?.at ?? (spot && (spot.split(',').map(Number) as LngLat))) || null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- kamera rusza tylko przy zmianie zadania albo trybu
  }, [selected?.id, aiming])

  useEffect(() => {
    if (permission?.granted === false) update(({ me, ...now }) => now) // bez zgody stare miejsce dawałoby złe odległości
    if (!permission?.granted) return
    const watch = Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 10 }, ({ coords }) => {
      update((now) => ({ ...now, me: [coords.longitude, coords.latitude] }))
      setFound(true)
    })
    watch.catch(() => {}) // o błędzie mówi przycisk lokalizacji, tu nikt o nią nie prosił
    return () => { watch.then((w) => w.remove(), () => {}) }
  }, [permission?.granted])

  useEffect(() => {
    if (found && state.me && !selected && !aiming && !dragged.current) move(state.me, 13)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mapa skacze do użytkownika tylko raz, potem nie wyrywa mu się z ręki
  }, [found])

  useEffect(() => {
    reticle.at = async () => { const [lng, lat] = await map.current!.unproject([aim.x, aim.y]); return [lng, lat] }
  })

  const press = (task: Task, shop?: LngLat) => {
    if (selected?.id === task.id || aiming) { if (shop) move(shop, 16) }
    else if (selected) router.setParams({ id: task.id })
    else showTask(task)
  }

  // Dotknięta nazwa sklepu albo miejsca. Najpierw dokładnie pod palcem, a dopiero potem obok, żeby nie złapać sąsiada.
  const placeAt = async ([x, y]: PressEvent['point']) => {
    for (const r of [1, 12]) {
      const [hit] = await map.current!.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ['poi', 'near-name'] })
      if (hit?.geometry.type === 'Point') {
        const [lng, lat] = hit.geometry.coordinates
        return { at: [lng, lat] as LngLat, name: nameOf(hit.properties) }
      }
    }
  }

  // Z bardzo bliska podpisujemy ikonki koło środka. Czekamy chwilę, aż mapa po ruchu ustali, które się mieszczą.
  const nameCenter = () => {
    clearTimeout(looking.current)
    looking.current = setTimeout(async () => {
      if (!map.current || (await map.current.getZoom()) < NAMES_FROM) return
      const [[lng, lat], icons] = await Promise.all([map.current.unproject([aim.x, aim.y]), map.current.queryRenderedFeatures([[aim.x - 130, aim.y - 150], [aim.x + 130, aim.y + 150]], { layers: ['poi'] })])
      const next = icons.map(({ geometry, properties }): GeoJSON.Feature => {
        const name = nameOf(properties)
        const [x, y] = (geometry as GeoJSON.Point).coordinates
        const far = Math.hypot((x - lng) * Math.cos((lat * Math.PI) / 180), y - lat) // bliżej środka = pierwszeństwo, gdy jest ciasno
        return { type: 'Feature', geometry, properties: { name, far, label: name.length > 28 ? `${name.slice(0, 26)}…` : name } } // mapa nie łamie wierszy przy własnym foncie
      })
      setNear((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next)) // bez zmian nie rysujemy, bo rysowanie znów by tu wróciło
    }, 350)
  }

  const pressMap = async ({ point, lngLat }: PressEvent) => {
    const hit = place === 'no' && aiming ? undefined : await placeAt(point)
    if (aiming) {
      move(hit?.at ?? [lngLat[0], lngLat[1]])
      if (hit && path === '/add') router.setParams({ name: hit.name })
    } else if (hit) {
      const form = { pathname: '/add', params: { at: hit.at.join(), name: hit.name } } as const
      if (selected) router.replace(form)
      else router.push(form)
    } else if (selected) router.back()
  }

  const toggle3d = () => {
    pitched.current = !pitched.current
    setIs3d(pitched.current)
    move(selected?.at ?? null, pitched.current ? 15 : 0)
  }

  const locate = async () => {
    setLocating(true)
    try {
      const { granted } = await askPermission()
      if (!granted) {
        Alert.alert('Brak dostępu do lokalizacji', 'Włącz ją w Ustawieniach, żeby widzieć odległość do zadań.', [
          { text: 'Nie teraz', style: 'cancel' }, { text: 'Ustawienia', onPress: () => Linking.openSettings() }])
        return
      }
      const { coords } = await Location.getCurrentPositionAsync()
      const me: LngLat = [coords.longitude, coords.latitude]
      update((now) => ({ ...now, me }))
      move(me, 13)
    } catch {
      Alert.alert('Nie udało się ustalić lokalizacji', 'Spróbuj jeszcze raz za chwilę.')
    } finally {
      setLocating(false)
    }
  }

  return (
    <View style={[m.root, { backgroundColor: look.water }]}>
      <Map ref={map} style={StyleSheet.absoluteFill} mapStyle={look.style} logo={false} compass={false} tintColor={look.ink}
        attributionPosition={{ top: 8, left: 16 }}
        onRegionWillChange={({ nativeEvent }) => { if (nativeEvent.userInteraction) dragged.current = true }}
        onRegionDidChange={nameCenter} onDidFinishRenderingMapFully={nameCenter}
        onPress={({ nativeEvent }) => pressMap(nativeEvent)}>
        <Camera ref={camera} initialViewState={start} />
        <Images images={poiImages} />
        <GeoJSONSource id="near" data={{ type: 'FeatureCollection', features: near }}><Layer {...look.names} /></GeoJSONSource>
        {is3d && <Layer {...look.buildings} />}
        {state.me && (
          <Marker id="me" lngLat={state.me}>
            <View accessible accessibilityLabel="Ty" style={m.me}><Text allowFontScaling={false} style={m.meText}>▲</Text></View>
          </Marker>
        )}
        {state.tasks.map((task) => (
          <Fragment key={task.id}>
            {task.at && !(path === '/add' && task.id === id) && <Pin id={task.id} at={task.at} task={task} label={task.title} tag={distance(state.me, task.at) ?? task.title} selected={task.id === selected?.id} onPress={() => press(task)} />}
            {task.shops?.map((shop) => !(path === '/shop' && shop.id === shopId) && (
              <Pin key={shop.id} id={shop.id} at={shop.at} task={task} shop label={`${shop.name}, ${task.title}`} tag={shop.name} selected={task.id === selected?.id} onPress={() => press(task, shop.at)} />
            ))}
          </Fragment>
        ))}
      </Map>

      <View pointerEvents="none" style={[m.scrim, { height: insets.top + 24 }]} />
      {aiming && place !== 'no' && <View pointerEvents="none" style={[m.reticle, { left: aim.x - 34, top: aim.y - 34 }]}><Picture source={RING} style={m.reticleRing} /><View style={m.reticleDot} /></View>}

      {/* Szkło jak w pasku na dole, trochę ciemniejsze, żeby białe ikony było widać na jasnych ulicach. */}
      <Host matchContents colorScheme="dark" style={[m.tools, { top: insets.top + 8 }]}>
        <VStack spacing={0} modifiers={[glassEffect({ glass: { variant: 'regular', interactive: true, tint: 'rgba(23,23,36,.3)' }, shape: 'capsule' })]}>
          <Button onPress={locate} modifiers={[buttonStyle('plain'), disabled(locating), accessibilityLabel('Pokaż moją lokalizację')]}>
            <Image systemName="location.fill" color="#fff" modifiers={TOOL} />
          </Button>
          <Button onPress={toggle3d} modifiers={[buttonStyle('plain'), accessibilityLabel(is3d ? 'Widok płaski' : 'Widok 3D')]}>
            <Image systemName={is3d ? 'view.2d' : 'view.3d'} color="#fff" modifiers={TOOL} />
          </Button>
        </VStack>
      </Host>
    </View>
  )
}

/** Duża ikonka mówi, czyje to zadanie, a mały koszyk, że to sklep z jego listy. */
function Pin({ id, at, task, shop, label, tag, selected, onPress }: { id: string; at: LngLat; task: Task; shop?: boolean; label: string; tag: string; selected: boolean; onPress: () => void }) {
  const state = useApp()
  return (
    <Marker id={id} lngLat={at} anchor="top" offset={[0, -59]} onPress={(event) => { event.stopPropagation(); onPress() }}>{/* inaczej mapa dostaje ten sam dotyk i zamyka arkusz */}
      <View accessible accessibilityRole="button" accessibilityLabel={[label, task.big && 'duży priorytet', distance(state.me, at)].filter(Boolean).join(', ')} style={m.pin}>
        <View style={m.ring}>
          {selected && <Picture source={RING} style={m.reticleRing} />}
          <Badge {...taskBadge(task, state)} pin size={38} />
          {shop && <View style={m.cart}><Symbol name="cart.fill" size={16} /></View>}
        </View>
        <MapTag>{tag}</MapTag>
      </View>
    </Marker>
  )
}

const m = StyleSheet.create({
  root: { flex: 1 },
  me: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.dark, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  meText: { color: '#fff', fontSize: 13 },
  pin: { width: 110, alignItems: 'center' },
  ring: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' }, // czubek dzióbka jest 59 od góry i to on stoi na miejscu
  cart: { position: 'absolute', right: -4, bottom: 5, width: 30, height: 30, borderRadius: 15, backgroundColor: C.dark, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  reticle: { position: 'absolute', width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  reticleRing: { position: 'absolute', width: 68, height: 68 },
  reticleDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: C.pink, borderWidth: 1, borderColor: C.dark },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundImage: 'linear-gradient(180deg, rgba(23,23,36,.6) 0%, rgba(23,23,36,0) 100%)' }, // czytelny zegar i bateria
  tools: { position: 'absolute', right: 21 }, // równo z plusem na dole
})
