import { Camera, GeoJSONSource, Images, Layer, Map, Marker, type CameraRef, type MapRef, type PressEvent } from '@maplibre/maplibre-react-native'
import * as Location from 'expo-location'
import { router, useGlobalSearchParams, usePathname } from 'expo-router'
import { Fragment, useEffect, useEffectEvent, useRef, useState } from 'react'
import { AccessibilityInfo, AppState, Linking, Image as Picture, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { lang, tr } from '../../lang'
import { allDone, branches, count, distance, fit, inShop, type LngLat, type Shop, type Task } from '../../logic'
import { day, dots, NAMES_FROM, night, view } from '../../mapStyle'
import { poiImages } from '../../poiImages'
import { ask, reticle, setMe, tell, useApp } from '../../store'
import { C, Corner, MapCredit, MapTag, MapTools, parseAt, PinBadge, s, showTask, Symbol, taskBadge, useNight } from '../../ui'

const RING = require('../../../assets/ring.png')
const REACH = 34 // promień celownika na ekranie
const CITY = 10 // od tego zbliżenia widać miasto, a nie cały kraj
const nameOf = (names: GeoJSON.GeoJsonProperties) => String(names?.[`name:${lang}`] ?? names?.['name:latin'] ?? names?.name)
const POLAND = { center: [19.4, 52] as LngLat, zoom: 5 } // zanim wiadomo, gdzie jest telefon
/** Czytnik ekranu widzi pinezki tylko przez natywną mapę: nazwę bierze z `title` (nie ma go w typach), a pustą kopię z rogu ekranu trzeba schować. */
const spoken = (title: string) => ({ title, accessibilityElementsHidden: true })
const placesOf = ({ at, shops }: Pick<Task, 'at' | 'shops'>) => [...(at ? [at] : []), ...(shops ?? []).map((shop) => shop.at)]

export default function MapScreen() {
  const insets = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  const look = useNight() ? night : day
  const state = useApp()
  const path = usePathname()
  const { id, shop: shopId, place, at: spot } = useGlobalSearchParams<{ id?: string; shop?: string; place?: string; at?: string }>()
  const aiming = path === '/add' || path === '/shop' // na środku celownik, a nie wybrane zadanie
  const placeless = place === 'no'
  const task = path.startsWith('/task/') || aiming ? state.tasks.find((t) => t.id === id) : undefined
  const history = path.startsWith('/past/') ? state.history ?? [] : []
  const selected = aiming ? undefined : task ?? history.find((t) => t.id === id)
  const focus = path.startsWith('/task/') ? task?.shops?.find((shop) => shop.id === shopId)?.id : undefined // sklep dotknięty na mapie
  const [start] = useState(() => { const center = state.me ?? state.tasks.find((t) => t.at)?.at; return center ? { center, zoom: 12.6 } : POLAND })
  const [ready, setReady] = useState(false) // wcześniej mapa nie przyjmuje poleceń
  const [is3d, setIs3d] = useState(false)
  const [locating, setLocating] = useState(false)
  const [near, setNear] = useState<GeoJSON.Feature[]>([])
  const looking = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [permission, askPermission, checkPermission] = Location.useForegroundPermissions({ request: process.env.EXPO_OS !== 'android' })
  // iPhone pyta sam tylko za pierwszym razem, a Android pytałby po odmowie przy każdym starcie.
  useEffect(() => { if (process.env.EXPO_OS === 'android' && permission?.status === 'undetermined') askPermission() }, [permission?.status, askPermission])
  const map = useRef<MapRef>(null)
  const camera = useRef<CameraRef>(null)
  const pitched = useRef(false)
  const settled = useRef(false) // mapa skacze do użytkownika tylko raz, potem nie wyrywa mu się z ręki
  const zoomed = useRef(start.zoom)
  const target = useRef<{ center: LngLat; zoom: number } | undefined>(start) // dokąd mapa właśnie jedzie; na początku start, bo zaraz po zalogowaniu mapa zgłasza jeszcze środek 0,0
  const moved = useRef(false)
  const here = useRef(path)
  useEffect(() => { here.current = path }, [path])

  // Arkusz zasłania dół ekranu, więc środkiem mapy jest środek tego, co widać nad nim.
  const covered = height * (aiming ? 0.5 : selected ? 0.44 : 0)
  const aim = { x: width / 2, y: (insets.top + height - covered) / 2 }

  /** Bez `center` mapa zostaje w miejscu, a gdy właśnie gdzieś jedzie, to tam dojeżdża. Przechył idzie zawsze, żeby przerwana animacja 2D/3D nie została w połowie. */
  const move = async (center: LngLat | null, { min = 0, zoom }: { min?: number; zoom?: number } = {}) => {
    if (!map.current) return
    const [now, tilt, still] = await Promise.all([map.current.getCenter(), map.current.getPitch(), AccessibilityInfo.isReduceMotionEnabled()])
    const next = { center: center ?? target.current?.center ?? (now as LngLat), zoom: zoom ?? Math.max(target.current?.zoom ?? zoomed.current, min) }
    camera.current?.easeTo({
      center: next.center, ...view(next.zoom, pitched.current ? 58 : 0, tilt),
      padding: { top: covered ? insets.top : 0, bottom: covered, left: 0, right: 0 }, ...(still && { duration: 0 }),
    })
    target.current = next
  }
  /** Mapa tak, żeby było widać wszystkie te miejsca. */
  const show = (places: LngLat[]) => {
    if (places.length === 1) return move(places[0], { min: 14 })
    const all = fit(places, width - 200, height - covered - insets.top - 130) // zapas na podpisy i przyciski po prawej
    move(all.center, { zoom: all.zoom })
  }
  /** Ustawia celownik i od razu włącza miejsce w formularzu. `name` i `at` w adresie: nazwane miejsce, które jest w celowniku. */
  const pick = (at: LngLat, name?: string, min?: number) => {
    move(at, { min })
    if (aiming) router.setParams({ place: 'yes', name, at: name && at.join() })
  }

  const open = useEffectEvent(() => {
    if (path === '/add' && !task && !place && (target.current?.zoom ?? zoomed.current) < CITY) router.setParams({ place: 'no' }) // inaczej nowe zadanie trafiałoby na środek kraju
    const places = selected ? placesOf(task ?? selected) : []
    if (places.length) show(places)
    else move((aiming && (path === '/shop' ? task?.shops?.find((shop) => shop.id === shopId)?.at : task?.at ?? parseAt(spot))) || null)
  })
  useEffect(() => { if (ready) open() }, [ready, selected?.id, aiming, covered])

  const found = useEffectEvent((me: LngLat) => {
    setMe(me)
    if (!settled.current && !selected && (!aiming || zoomed.current < CITY)) move(me, { min: 13 })
    settled.current = true
  })
  useEffect(() => {
    const watch = AppState.addEventListener('change', (now) => { if (now === 'active') checkPermission() }) // zgodę można zmienić w Ustawieniach, a apka działa wtedy dalej
    return () => watch.remove()
  }, [checkPermission])
  useEffect(() => {
    if (permission?.granted === false) setMe(undefined) // bez zgody stare miejsce dawałoby złe odległości
    if (!permission?.granted || !ready) return
    const watch = Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 10, mayShowUserSettingsDialog: false }, ({ coords }) => found([coords.longitude, coords.latitude]))
    watch.catch(() => {}) // o błędzie mówi przycisk lokalizacji, tu nikt o nią nie prosił (dlatego też Android nie pokazuje przy tym okienka o dokładności)
    return () => { watch.then((w) => w.remove(), () => {}) }
  }, [permission?.granted, ready])

  const locate = async () => {
    if (state.me) return pick(state.me, undefined, 13)
    setLocating(true)
    try {
      if (!(await askPermission()).granted) {
        return ask({ title: tr('Brak dostępu do lokalizacji'), text: tr('Włącz ją w Ustawieniach, żeby widzieć odległość do zadań.'), cancel: tr('Nie teraz'), choices: [{ label: tr('Ustawienia'), kind: 'main', run: () => Linking.openSettings() }] })
      }
      const { coords } = await Location.getCurrentPositionAsync()
      const me: LngLat = [coords.longitude, coords.latitude]
      settled.current = true
      setMe(me); pick(me, undefined, 13)
    } catch {
      tell(tr('Nie udało się ustalić lokalizacji'), tr('Spróbuj jeszcze raz za chwilę.'))
    } finally {
      setLocating(false)
    }
  }

  useEffect(() => {
    reticle.at = async () => { const [lng, lat] = await map.current!.unproject([aim.x, aim.y]); return [lng, lat] }
    reticle.near = () => (target.current?.zoom ?? zoomed.current) >= CITY
  })

  // Dotknięta ikonka albo nazwa. Najpierw dokładnie pod palcem, a dopiero potem obok, żeby nie złapać sąsiada.
  const placeAt = async (x: number, y: number, reach = [1, 12]) => {
    for (const r of reach) {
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
      if (!map.current || zoomed.current < NAMES_FROM) return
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

  // Po przesunięciu mapy w celowniku jest już inne miejsce, więc zmienia się też jego nazwa.
  const aimed = async () => {
    if (!aiming || placeless || !map.current) return
    const hit = await placeAt(aim.x, aim.y, [1, 12, REACH])
    const last = parseAt(spot), was = last && await map.current?.project(last)
    if (here.current !== path) return // arkusz zdążył się zamknąć
    if (!hit && was && Math.hypot(was[0] - aim.x, was[1] - aim.y) < REACH) return // to samo miejsce, tylko z daleka nie widać jego ikonki
    if (hit?.name !== undefined || last) router.setParams({ name: hit?.name, at: hit?.at.join() })
  }

  const pressMap = async ({ point: [x, y], lngLat }: PressEvent) => {
    const hit = await placeAt(x, y)
    if (here.current !== path) return
    if (aiming) pick(hit?.at ?? [lngLat[0], lngLat[1]], hit?.name)
    else if (hit) {
      const form = { pathname: '/add', params: { at: hit.at.join(), name: hit.name, place: 'yes' } } as const
      if (selected) router.replace(form)
      else router.push(form)
    } else if (selected) router.back()
  }
  const pressPin = (task: Task, shop?: Shop) => {
    if (aiming) pick(shop?.at ?? task.at!, shop?.name)
    else if (selected?.id === task.id) {
      router.setParams({ shop: shop?.id })
      if (shop) move(shop.at, { min: focus === shop.id ? 16 : 0 }) // dopiero drugie dotknięcie przybliża, żeby dało się przejść do sąsiedniego sklepu
      else show(placesOf(task))
    } else if (selected) router.setParams({ id: task.id, shop: shop?.id })
    else showTask(task, shop?.id)
  }
  const toggle3d = () => {
    pitched.current = !pitched.current
    setIs3d(pitched.current)
    move(selected?.at ?? null, { min: pitched.current ? 15 : 0 })
  }

  const faded = (other: Task) => !!task && !aiming && task.id !== other.id && placesOf(task).length > 1 // inne zadania nie mieszają się wtedy z jego sklepami
  return (
    <View style={[m.root, { backgroundColor: look.water }]}>
      <Map ref={map} style={StyleSheet.absoluteFill} mapStyle={look.style} logo={false} compass={false} tintColor={look.ink}
        attributionPosition={{ top: 8, left: 16 }}
        onDidFinishLoadingStyle={() => setReady(true)}
        onRegionWillChange={({ nativeEvent }) => {
          if (!nativeEvent.userInteraction) return
          settled.current = moved.current = true
          target.current = undefined
          if (path === '/add' && place !== 'yes') router.setParams({ place: 'yes' })
        }}
        onRegionDidChange={({ nativeEvent }) => { zoomed.current = nativeEvent.zoom; target.current = undefined; nameCenter(); if (moved.current) aimed() }}
        onDidFinishRenderingMapFully={() => { nameCenter(); if (moved.current) { moved.current = false; aimed() } }} // ikonki nowego miejsca mogły się dopiero wczytać
        onPress={({ nativeEvent }) => pressMap(nativeEvent)}>
        <Camera ref={camera} initialViewState={start} />
        <Images images={poiImages} />
        <GeoJSONSource id="lines" data={{ type: 'Feature', geometry: { type: 'MultiLineString', coordinates: task && !aiming ? branches(task) : [] }, properties: {} }}><Layer {...dots} /></GeoJSONSource>
        <GeoJSONSource id="near" data={{ type: 'FeatureCollection', features: near }}><Layer {...look.names} /></GeoJSONSource>
        {is3d && <Layer {...look.buildings} />}
        {state.me && (
          <Marker id="me" lngLat={state.me} {...spoken(tr('Ty'))}>
            <View style={m.meEdge}><View style={m.me}><Text allowFontScaling={false} style={m.meText}>▲</Text></View></View>
          </Marker>
        )}
        {history.map((past) => past.at && (
          <Marker key={past.id} id={past.id} lngLat={past.at} {...spoken(tr('Wykonane: {0}', past.title))} style={{ zIndex: past.id === selected?.id ? 2 : 1 }} onPress={(event) => { event.stopPropagation(); router.setParams({ id: past.id }) }}>
            <View style={m.box}>
              {past.id === selected?.id && <Picture source={RING} style={m.ring} />}
              <View style={m.past}><Symbol name="checkmark" size={16} color={C.edge} /></View>
            </View>
          </Marker>
        ))}
        {!history.length && state.tasks.map((one) => (
          <Fragment key={one.id}>
            {one.at && !(path === '/add' && one.id === id) && <Pin at={one.at} task={one} selected={one.id === selected?.id} ring={!focus} faded={faded(one)} onPress={() => pressPin(one)} />}
            {one.shops?.map((shop) => !(path === '/shop' && shop.id === shopId) && (
              <Pin key={shop.id} at={shop.at} task={one} shop={shop} selected={one.id === selected?.id} ring={focus ? focus === shop.id : !one.at} faded={faded(one)} onPress={() => pressPin(one, shop)} />
            ))}
          </Fragment>
        ))}
      </Map>

      <View pointerEvents="none" style={[m.scrim, { height: insets.top + 24 }]} />
      <MapCredit />
      {aiming && !placeless && <View pointerEvents="none" style={[m.box, m.reticle, { left: aim.x - 34, top: aim.y - 34 }]}><Picture source={RING} style={m.ring} /><View style={m.dot} /></View>}

      <MapTools locating={locating} is3d={is3d} style={[m.tools, { top: insets.top + 8 }]} onLocate={locate} onTilt={toggle3d} />
    </View>
  )
}

/** Główne zadanie ma dużą pinezkę ze swoim znakiem, a sklepy z jego listy mniejsze, z koszykiem albo ptaszkiem, gdy wszystko tam kupione. Zadanie bez własnego miejsca ma dużą przy każdym sklepie, bo inaczej nie byłoby widać, czyje jest. */
function Pin({ at, task, shop, selected, ring, faded, onPress }: { at: LngLat; task: Task; shop?: Shop; selected: boolean; ring: boolean; faded: boolean; onPress: () => void }) {
  const state = useApp()
  const small = !!shop && !!task.at
  const box = small ? 56 : 68 // pole razem z celownikiem
  const things = shop ? inShop(task.items, shop.id) : [], bought = allDone(things)
  const bags = things.length > 0 && count(things)
  const cart = bought ? 'checkmark' : 'cart.fill'
  const far = distance(state.me, at)
  return (
    // Na miejscu stoi czubek dzióbka, a nie góra pola.
    <Marker id={shop?.id ?? task.id} lngLat={at} anchor="top" offset={[0, small ? -48 : -59]} style={{ zIndex: (selected ? 2 : 0) + (small ? 0 : 1) }}
      {...spoken([shop && [shop.name, bags].filter(Boolean).join(' '), task.title, task.group && tr('grupa {0}', task.group.name), task.fresh && tr('nowe'), task.big && tr('duży priorytet'), far].filter(Boolean).join(', '))}
      onPress={(event) => { event.stopPropagation(); onPress() }}>{/* inaczej mapa dostaje ten sam dotyk i zamyka arkusz */}
      <View style={[m.pin, { width: selected ? 160 : box }, faded && m.faded]}>
        <View style={[m.box, { width: box, height: box }]}>
          {selected && ring && <Picture source={RING} style={[m.ring, { width: box, height: box }]} />}
          {small ? <PinBadge text="" icon={cart} big={task.big} size={30} /> : <PinBadge {...taskBadge(task, state, false)} />}
          {!small && task.group && <Corner icon="person.2.fill" size={30} style={m.right} />}
          {!small && shop && (bought || task.icon !== 'cart.fill') && <Corner icon={cart} size={30} style={task.group ? m.left : m.right} />}
        </View>
        {/* podpis ma tylko wybrana pinezka, inaczej nachodzą na siebie */}
        {selected && <View style={m.tag}><MapTag>{shop?.name.toUpperCase() ?? far ?? task.title.toUpperCase()}</MapTag>{bags && <MapTag>{bags}</MapTag>}</View>}
      </View>
    </Marker>
  )
}

const m = StyleSheet.create({
  root: { flex: 1 },
  meEdge: { width: 35, height: 35, borderRadius: 17.5, backgroundColor: '#0e0d13', alignItems: 'center', justifyContent: 'center' },
  me: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#15161d', borderWidth: 2, borderColor: '#3b3e49', alignItems: 'center', justifyContent: 'center' },
  meText: { color: '#fff', fontSize: 13 },
  box: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 68, height: 68 },
  reticle: { position: 'absolute' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.pink, borderWidth: 1, borderColor: C.dark },
  past: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.mapPink, borderWidth: 2, borderColor: C.edge, alignItems: 'center', justifyContent: 'center' },
  pin: { alignItems: 'center' },
  faded: { opacity: 0.35 },
  right: { position: 'absolute', right: -4, bottom: 5, borderWidth: 2 },
  left: { position: 'absolute', left: -4, bottom: 5, borderWidth: 2 },
  tag: { ...s.inline, gap: 2, maxWidth: 160 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundImage: 'linear-gradient(180deg, rgba(23,23,36,.6) 0%, rgba(23,23,36,0) 100%)' }, // czytelny zegar i bateria
  tools: { position: 'absolute', right: 21 }, // równo z plusem na dole
})
