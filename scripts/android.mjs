// Robi obrazki na Androida: ikonki, znaczki miejsc na mapę i ikonę apki. Symboli SF wolno używać tylko na iPhonie, więc tu są te same ikonki Phosphor (licencja MIT) co na stronie.
// Potrzebuje strony w sąsiednim katalogu, bo stamtąd bierze ikonki i bibliotekę do obrazków. Użycie: node scripts/android.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const web = '../grand-favor-web/node_modules'
const sharp = createRequire(import.meta.url)(`../${web}/sharp`)
const icon = (name) => {
  const [file, weight = 'fill'] = name.split(':')
  return [...readFileSync(`${web}/@phosphor-icons/core/assets/${weight}/${file}${weight === 'regular' ? '' : `-${weight}`}.svg`, 'utf8').matchAll(/<path d="([^"]+)"/g)].map((path) => path[1]).join('')
}

// Nazwy symboli z iPhone'a, żeby reszta kodu była wspólna. Lista jest też w src/native.android.tsx.
const icons = {
  'camera.macro': 'flower', 'cart.fill': 'shopping-cart', 'shippingbox.fill': 'package', 'gift.fill': 'gift', 'fork.knife': 'fork-knife', 'house.fill': 'house', 'wrench.and.screwdriver.fill': 'wrench',
  'car.fill': 'car', 'pills.fill': 'pill', 'pawprint.fill': 'paw-print', 'banknote.fill': 'money', 'phone.fill': 'phone', 'checkmark': 'check:bold', 'checklist': 'list-checks:bold', 'chart.line.uptrend.xyaxis': 'chart-line-up:bold',
  'checkmark.circle.fill': 'check-circle', 'checkmark.seal.fill': 'seal-check', 'circle': 'circle:regular', 'xmark': 'x:bold', 'xmark.circle.fill': 'x-circle', 'person.2.fill': 'users', 'person.badge.plus': 'user-plus', 'heart.fill': 'heart',
  'chevron.right': 'caret-right:bold', 'chevron.left': 'caret-left:bold', 'chevron.up.chevron.down': 'caret-up-down:bold', 'trash': 'trash', 'mappin': 'map-pin', 'ellipsis': 'dots-three:bold', 'plus': 'plus:bold', 'pencil': 'pencil-simple',
  'clock.arrow.circlepath': 'clock-counter-clockwise:bold', 'arrow.triangle.turn.up.right.diamond.fill': 'arrow-bend-up-right:bold', 'paperplane.fill': 'paper-plane-tilt', 'bell.fill': 'bell', 'bell.badge.fill': 'bell-ringing',
  'location.fill': 'navigation-arrow', 'clock.fill': 'clock', 'doc.text.fill': 'file-text', 'hand.raised.fill': 'hand-palm', 'map.fill': 'map-trifold',
}
mkdirSync('assets/icon-android', { recursive: true })
for (const [name, from] of Object.entries(icons)) writeFileSync(`assets/icon-android/${name.replaceAll('.', '_')}.xml`,
  `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="256" android:viewportHeight="256">\n  <path android:fillColor="#fff" android:pathData="${icon(from)}"/>\n</vector>\n`)

// Kształty i kolory takie jak w scripts/images.swift i na stronie (src/poiTile.ts).
const dark = '#1b1a24'
const tile = 'M8 2H22A6 6 0 0 1 28 8V22A6 6 0 0 1 22 28H19L15 33L11 28H8A6 6 0 0 1 2 22V8A6 6 0 0 1 8 2Z'
const disc = 'M15 33L10.5 27.2A13 13 0 1 1 19.5 27.2Z'
const octagon = 'M10 2H20L28 10V20L20 28H19L15 33L11 28H10L2 20V10Z'
const places = [
  ['#ffb3c1', tile, { 'jacket.fill': 'hoodie', 'shoe.fill': 'sneaker', 'gift.fill': 'gift', 'bag.fill': 'handbag', 'eyeglasses': 'eyeglasses', 'iphone': 'device-mobile', 'camera.macro': 'flower' }],
  ['#7fd6ff', tile, { 'cart.fill': 'shopping-cart', 'fork.knife': 'fork-knife', 'takeoutbag.and.cup.and.straw.fill': 'hamburger', 'cup.and.saucer.fill': 'coffee', 'birthday.cake.fill': 'cake' }],
  ['#c39bff', tile, { 'wineglass.fill': 'wine', 'mug.fill': 'beer-stein', 'theatermasks.fill': 'mask-happy' }],
  ['#53f5dc', tile, { 'bed.double.fill': 'bed', 'car.fill': 'car', 'fuelpump.fill': 'gas-pump' }],
  ['#ffd14f', octagon, { 'star.fill': 'star', 'building.columns.fill': 'bank' }],
  ['#a5b4ff', disc, { 'dumbbell.fill': 'barbell', 'shield.fill': 'shield' }],
  ['#ff7f8e', disc, { 'cross.fill': 'first-aid', 'pills.fill': 'pill' }],
  ['#ffab5e', tile, { 'graduationcap.fill': 'graduation-cap', 'book.fill': 'book', 'envelope.fill': 'envelope' }],
  ['#6fe58b', tile, { 'banknote.fill': 'money' }],
  ['#53f5dc', '', { 'tram.fill': 'train', 'bus.fill': 'bus', 'parkingsign': 'letter-circle-p', 'bicycle': 'bicycle' }],
  ['#6fe58b', '', { 'tree.fill': 'tree' }],
  ['#a5b4ff', '', { 'pawprint.fill': 'paw-print' }],
  ['#ffb3c1', '', { 'scissors': 'scissors' }],
  ['#ffffff', '', { 'building.2.fill': 'buildings', 'mappin': 'map-pin' }],
]
const png = (svg, size, file) => sharp(Buffer.from(svg), { density: 72 * 4 }).resize(size).png().toFile(file)
for (const [color, outline, names] of places) {
  const size = outline ? 18 : 25, at = `translate(${(30 - size) / 2} ${outline ? 6 : 34 - size}) scale(${size / 256})`
  for (const [name, from] of Object.entries(names)) await png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 35" width="30" height="35" stroke-linejoin="round">
    ${outline && `<path d="${outline}" fill="${color}" stroke="${dark}" stroke-width="3" paint-order="stroke"/>`}
    <path transform="${at}" d="${icon(from)}" ${outline ? `fill="${dark}"` : `fill="${color}" stroke="${dark}" stroke-width="44" paint-order="stroke"`}/></svg>`, 90, `assets/poi/${name}@3x.android.png`)
}

// Ikona apki: telefon sam wycina kształt i pokazuje tylko środek, więc mapa jest z przodu mniejsza niż na iPhonie, a tło osobno.
const [, defs, rest] = /(<defs>.*?<\/defs>)([^]*)<\/svg>/.exec(readFileSync('assets/icon.svg', 'utf8'))
const [ring, pin] = [rest.indexOf('<g fill="none" stroke="#fff"'), rest.indexOf('<path d="M190 134')]
const layer = (shapes, zoom) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs}<g transform="translate(256 256) scale(${zoom}) translate(-256 -256)">${shapes}</g></svg>`
const heart = /<path d="(M256\.0[^"]+)"/.exec(rest)[1], shape = /<path d="(M190 134[^"]+)"/.exec(rest)[1]
const white = `<path fill="#fff" fill-rule="evenodd" d="${shape}${heart}"/>`
await png(layer(rest.slice(0, ring), 1), 432, 'assets/android-icon-background.png')
await png(layer(rest.slice(ring), 0.7), 432, 'assets/android-icon-foreground.png')
await png(layer(white, 0.8), 432, 'assets/android-icon-monochrome.png')
await png(layer(white, 1.6), 96, 'assets/android-notification.png') // telefon bierze z niej tylko kształt
if (pin < ring) throw new Error('Ikona ma inną kolejność warstw')
