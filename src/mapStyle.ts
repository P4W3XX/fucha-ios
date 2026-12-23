import type { LayerProps, StyleSpecification } from '@maplibre/maplibre-react-native'

// Kolory zdjęte ze screenów GTA (dzień i noc), dane: OpenStreetMap (schemat OpenMapTiles).
const DAY = {
  land: '#74a18c', wood: '#669680', park: '#549478', farm: '#82a073', sand: '#d5caa0', ice: '#d5dde4',
  city: '#b0b7bf', water: '#4ea8c6', road: '#d8d9e1', path: '#c6c9d2', apron: '#c2c5ce',
  highway: '#e4e5d8', stripe: '#bec1b6', rail: '#96a3b8',
  low: '#a4b4cc', mid: '#94a4c0', high: '#8494b4', edge: '#8c9bb8', relief: 1,
  halo: 'rgba(30,34,50,.75)', waterName: '#e2f4ff',
}
const NIGHT: typeof DAY = {
  land: '#0e1330', wood: '#083a40', park: '#004f47', farm: '#122a3a', sand: '#4f4a60', ice: '#4b5b83',
  city: '#13183a', water: '#4a4a80', road: '#666c84', path: '#454b66', apron: '#2a3150',
  highway: '#9293a4', stripe: '#6f7288', rail: '#3f4662',
  low: '#2f3b5e', mid: '#374669', high: '#4b5b83', edge: '#1b2247', relief: 0.25,
  halo: 'rgba(8,10,28,.85)', waterName: '#c3c4ee',
}

const zoomed = (...stops: number[]) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops]
const is = (...classes: string[]) => ['match', ['get', 'class'], classes, true, false]
const fill = (id: string, layer: string, color: unknown, filter?: unknown, extra = {}) =>
  ({ id, type: 'fill', source: 'osm', 'source-layer': layer, paint: { 'fill-color': color }, ...(filter ? { filter } : {}), ...extra })
const line = (id: string, layer: string, color: string, width: unknown, filter: unknown, paint = {}, minzoom = 0) =>
  ({ id, type: 'line', source: 'osm', 'source-layer': layer, minzoom, filter,
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width, ...paint } })
const placeName = ['coalesce', ['get', 'name:pl'], ['get', 'name:latin'], ['get', 'name']]
const label = (id: string, layer: string, filter: unknown, size: unknown, halo: string, extra: { layout?: object; minzoom?: number; maxzoom?: number } = {}, color = '#fff') =>
  ({ id, type: 'symbol', source: 'osm', 'source-layer': layer, ...(filter ? { filter } : {}),
    layout: { 'text-field': placeName, 'text-font': ['Bebas Neue'],
      'text-transform': 'uppercase', 'text-letter-spacing': 0.04, 'text-size': size, 'text-max-width': 9, ...extra.layout },
    paint: { 'text-color': color, 'text-halo-color': halo, 'text-halo-width': 1.4, 'text-halo-blur': 0.6 },
    minzoom: extra.minzoom ?? 0, maxzoom: extra.maxzoom ?? 24 })

const highway = is('motorway', 'trunk')
const highwayWidth = zoomed(5, 0.6, 9, 2, 13, 6, 16, 20, 19, 80)
// Mniejsza liczba = ważniejsze miejsce w okolicy. Przystanki i bankomaty ustępują reszcie, bo jest ich najwięcej.
const poiRank = ['+', ['coalesce', ['get', 'rank'], 999], ['match', ['get', 'subclass'], ['tram_stop', 'bus_stop', 'atm', 'parking'], 1000, 0]]
// Ikonka i rodzaje miejsc, które ją dostają (class albo subclass z OpenMapTiles). Obrazki rysuje scripts/poi.swift.
export const POI = {
  'jacket.fill': ['clothing_store', 'boutique', 'tailor', 'fabric', 'second_hand'],
  'shoe.fill': ['shoes'],
  'cart.fill': ['grocery', 'supermarket', 'convenience', 'general', 'greengrocer', 'frozen_food', 'wholesale', 'butcher'],
  'gift.fill': ['gift', 'toys', 'jewelry', 'watches'],
  'camera.macro': ['florist', 'garden_centre'],
  'eyeglasses': ['optician'],
  'iphone': ['mobile_phone', 'electronics', 'computer', 'hifi'],
  'pawprint.fill': ['pet', 'veterinary', 'zoo', 'dog_park'],
  'scissors': ['hairdresser', 'beauty'],
  'fork.knife': ['restaurant', 'food_court'],
  'takeoutbag.and.cup.and.straw.fill': ['fast_food'],
  'cup.and.saucer.fill': ['cafe', 'coffee', 'tea'],
  'birthday.cake.fill': ['bakery', 'pastry', 'confectionery', 'chocolate', 'ice_cream'],
  'wineglass.fill': ['bar', 'alcohol_shop', 'nightclub'],
  'mug.fill': ['beer'],
  'bed.double.fill': ['lodging'],
  'pills.fill': ['pharmacy', 'chemist'],
  'cross.fill': ['hospital', 'doctors', 'dentist', 'clinic'],
  'banknote.fill': ['bank', 'atm'],
  'envelope.fill': ['post'],
  'shield.fill': ['police', 'fire_station'],
  'building.2.fill': ['office'],
  'building.columns.fill': ['museum', 'art_gallery', 'town_hall', 'place_of_worship'],
  'graduationcap.fill': ['school', 'college', 'kindergarten'],
  'book.fill': ['library', 'books'],
  'theatermasks.fill': ['theatre', 'cinema', 'music', 'escape_game'],
  'dumbbell.fill': ['sports_centre', 'stadium', 'swimming_pool', 'swimming', 'yoga', 'golf', 'ice_rink', 'pitch', 'sports'],
  'tree.fill': ['park', 'garden', 'playground', 'campsite'],
  'star.fill': ['attraction', 'castle', 'monument'],
  'tram.fill': ['railway'],
  'bus.fill': ['bus'],
  'bicycle': ['bicycle', 'bicycle_rental', 'bicycle_parking'],
  'parkingsign': ['parking'],
  'fuelpump.fill': ['fuel'],
  'car.fill': ['car', 'car_repair', 'car_parts'],
  'bag.fill': ['shop'],
  'mappin': [], // cała reszta
}
const poiIcon = (by: string, other: unknown) => ['match', ['get', by], ...Object.entries(POI).filter(([, kinds]) => kinds.length).flatMap(([icon, kinds]) => [kinds, icon]), other]
const buildingColor = (C: typeof DAY) => ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, C.low, 15, C.mid, 60, C.high]

const mapStyle = (C: typeof DAY) => ({
  version: 8,
  // Font wbudowany w apkę przez expo-font w app.json.
  'font-faces': { 'Bebas Neue': 'asset://BebasNeue_400Regular.ttf' },
  sources: {
    osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    relief: { type: 'raster', tiles: ['https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 6 },
  },
  layers: [
    // Z bliska teren bez opisu to zwykle zabudowa, więc jest szary jak miasto, a z daleka zielony.
    { id: 'land', type: 'background', paint: { 'background-color': ['interpolate', ['linear'], ['zoom'], 11, C.land, 12.5, C.city] } },
    { id: 'relief', type: 'raster', source: 'relief', maxzoom: 9,
      paint: { 'raster-saturation': -0.6, 'raster-brightness-max': C.relief, 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.4, 6, 0.3, 9, 0] } },
    fill('farm', 'landcover', C.farm, is('farmland')),
    fill('city', 'landuse', C.city, is('residential', 'commercial', 'industrial', 'retail', 'suburb', 'quarter', 'neighbourhood',
      'school', 'university', 'college', 'hospital', 'railway', 'bus_station', 'garages', 'military')),
    fill('wood', 'landcover', C.wood, is('wood', 'wetland')),
    fill('grass', 'landcover', C.park, is('grass')),
    fill('greenuse', 'landuse', C.park, is('cemetery', 'pitch', 'playground', 'zoo', 'stadium', 'track')),
    fill('sand', 'landcover', C.sand, is('sand')),
    fill('ice', 'landcover', C.ice, is('ice')),
    fill('water', 'water', C.water, ['!=', ['get', 'brunnel'], 'tunnel']),
    line('river', 'waterway', C.water, zoomed(8, 0.6, 14, 3, 18, 14), ['!=', ['get', 'brunnel'], 'tunnel']),
    fill('apron', 'aeroway', C.apron, ['==', ['geometry-type'], 'Polygon']),
    fill('plaza', 'transportation', C.path, ['==', ['geometry-type'], 'Polygon']),
    line('runway', 'aeroway', C.road, zoomed(10, 1, 14, 14, 17, 70), is('runway')),
    line('taxiway', 'aeroway', C.road, zoomed(11, 0.4, 14, 3, 17, 18), is('taxiway')),
    line('path', 'transportation', C.path, zoomed(14, 0.6, 17, 3, 19, 7), is('path', 'track'), {}, 14),
    line('service', 'transportation', C.road, zoomed(14, 0.8, 16, 4, 19, 20), is('service'), {}, 14),
    line('minor', 'transportation', C.road, zoomed(11, 0.4, 13, 1.8, 16, 12, 19, 52), is('minor'), {}, 11),
    line('main', 'transportation', C.road, zoomed(7, 0.5, 11, 1.8, 13, 4, 16, 17, 19, 68), is('primary', 'secondary', 'tertiary')),
    line('rail', 'transportation', C.rail, zoomed(10, 0.5, 14, 1.4, 17, 4), is('rail'), {}, 10),
    line('highway', 'transportation', C.highway, highwayWidth, highway),
    line('highway-stripe', 'transportation', C.stripe, zoomed(12, 0.4, 16, 1.6, 19, 4), highway,
      { 'line-gap-width': zoomed(12, 1, 16, 6, 19, 26) }, 12),
    line('border', 'boundary', '#fff', zoomed(2, 0.6, 8, 2), ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], { 'line-opacity': 0.6 }),
    fill('building', 'building', null, null, { minzoom: 13, paint: { 'fill-color': buildingColor(C), 'fill-outline-color': C.edge } }),
    // Sklepy i miejsca: im bliżej, tym więcej, a od zbliżenia 17 wszystkie, które się mieszczą.
    { id: 'poi', type: 'symbol', source: 'osm', 'source-layer': 'poi', minzoom: 15,
      filter: ['all', ['has', 'name'], ['step', ['zoom'], ['<=', poiRank, 10], 16, ['<=', poiRank, 100], 17, true]],
      layout: { 'icon-image': poiIcon('subclass', poiIcon('class', 'mappin')), 'icon-anchor': 'bottom', 'icon-padding': 2, 'symbol-sort-key': poiRank,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 15, 0.75, 17, 1] } },
    label('street-name', 'transportation_name', is('primary', 'secondary', 'tertiary', 'minor'), 13, C.halo,
      { minzoom: 15, layout: { 'symbol-placement': 'line' } }),
    label('water-name', 'water_name', null, 15, C.halo, {}, C.waterName),
    label('district', 'place', is('suburb', 'quarter', 'neighbourhood'), zoomed(11, 13, 16, 22), C.halo, { minzoom: 11.5, maxzoom: 17 }),
    label('village', 'place', is('village', 'hamlet'), 15, C.halo, { minzoom: 11 }),
    label('town', 'place', is('town'), 18, C.halo, { minzoom: 8, maxzoom: 15 }),
    label('city-name', 'place', is('city'), zoomed(4, 15, 10, 30), C.halo, { minzoom: 4, maxzoom: 13 }),
    label('country', 'place', is('country'), zoomed(1, 12, 6, 30), C.halo, { maxzoom: 7 }),
  ],
}) as unknown as StyleSpecification

const buildings3d = (C: typeof DAY) => ({
  id: 'building-3d', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: 13, afterId: 'building',
  filter: ['!=', ['get', 'hide_3d'], true],
  paint: { 'fill-extrusion-color': buildingColor(C), 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5],
    'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] },
}) as unknown as LayerProps

// Nazwy miejsc blisko środka ekranu. Leżą pod ikonkami, więc żadnej nie wypychają, a same szukają wolnej strony.
export const NAMES_FROM = 17.5
const names = (C: typeof DAY) => ({
  ...label('near-name', '', null, 14, C.halo, { minzoom: NAMES_FROM, layout: { 'text-field': ['get', 'label'], 'text-variable-anchor': ['top', 'top-left', 'top-right', 'left', 'right'], 'text-radial-offset': 0.7, 'text-padding': 0, 'symbol-sort-key': ['get', 'far'] } }),
  source: 'near', 'source-layer': undefined, beforeId: 'poi',
}) as unknown as LayerProps

export const day = { ink: '#1e1e2c', water: DAY.water, style: mapStyle(DAY), buildings: buildings3d(DAY), names: names(DAY) }
export const night = { ink: '#f4f3f8', water: NIGHT.water, style: mapStyle(NIGHT), buildings: buildings3d(NIGHT), names: names(NIGHT) }
