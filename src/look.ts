/** soft: tekst w panelach, card: wiersze w panelach, cardUp: w okienku zadania */
export const C = {
  pink: '#ff86ae', ink: '#1e1e2c', dark: '#171724', onPink: '#33172a', text: '#f4f3f8', soft: '#e9e8ee', dim: '#b9b7c8', line: 'rgba(255,255,255,.12)', card: 'rgba(255,255,255,.08)', cardUp: 'rgba(255,255,255,.12)',
  press: 'rgba(255,255,255,.06)', danger: '#ff7a72', error: '#ff9a93', remove: '#d9342b', mapPink: '#f584ae', heart: '#f0588f', edge: '#1b1a24', fresh: '#ffd23f', strip: '#232331',
}
/** head: nagłówki, show: tylko nazwa apki i „Zadanie wykonane”. Font sam ma grubość, więc `fontWeight` nic nie daje. Android zna fonty po nazwie pliku, a iPhone po nazwie w środku. */
export const F = process.env.EXPO_OS === 'android'
  ? { head: 'BarlowCondensed_600SemiBold', text: 'AlbertSans_400Regular', bold: 'AlbertSans_600SemiBold', show: 'BebasNeue_400Regular' }
  : { head: 'BarlowCondensed-SemiBold', text: 'AlbertSans-Regular', bold: 'AlbertSans-SemiBold', show: 'BebasNeue-Regular' }
/** Ikonki, których używa apka, pod nazwami z iPhone'a. Android rysuje je z assets/icon-android (scripts/android.mjs), więc nowa musi trafić i tu, i tam. */
export type SFSymbol = 'camera.macro' | 'cart.fill' | 'shippingbox.fill' | 'gift.fill' | 'fork.knife' | 'house.fill' | 'wrench.and.screwdriver.fill' | 'car.fill' | 'pills.fill' | 'pawprint.fill' | 'banknote.fill' | 'phone.fill'
  | 'checkmark' | 'checklist' | 'chart.line.uptrend.xyaxis' | 'checkmark.circle.fill' | 'checkmark.seal.fill' | 'circle' | 'xmark' | 'xmark.circle.fill' | 'person.2.fill' | 'person.badge.plus' | 'heart.fill' | 'chevron.right'
  | 'trash' | 'mappin' | 'ellipsis' | 'plus' | 'pencil' | 'clock.arrow.circlepath' | 'arrow.triangle.turn.up.right.diamond.fill' | 'paperplane.fill' | 'bell.fill' | 'bell.badge.fill' | 'location.fill' | 'clock.fill'
  | 'doc.text.fill' | 'hand.raised.fill' | 'map.fill'
