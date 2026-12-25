// Po `npm install` poprawia bibliotekę react-native-screens. Na Androidzie przyklejony dół arkusza (SheetFoot) wyłączał apkę, gdy układ zmieniał się w trakcie ruchu arkusza, np. przy wysuwaniu klawiatury.
// Można usunąć, gdy biblioteka przestanie rzucać tam błędem (4.31.0 jeszcze rzuca).
import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../node_modules/react-native-screens/android/src/main/java/com/swmansion/rnscreens/ScreenFooter.kt', import.meta.url)
const bad = 'else -> throw IllegalArgumentException("[RNScreens] use of stable-state method for unstable state")', good = 'else -> screenParent?.top ?: lastContainerHeight'
const code = readFileSync(file, 'utf8')
if (code.includes(bad)) writeFileSync(file, code.replace(bad, good))
else if (!code.includes(good)) throw new Error('react-native-screens wygląda inaczej. Sprawdź, czy scripts/patch.mjs jest jeszcze potrzebny.')
