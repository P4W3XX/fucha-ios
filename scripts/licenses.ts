// Licencje wszystkiego, co trafia do apki. Po dołożeniu albo aktualizacji bibliotek: `npm run licenses`.
import { execFileSync } from 'node:child_process'
import { globSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

const inside = 'node_modules/'
const read = (folder: string) => {
  const files = readdirSync(folder), file = files.find((f) => f === 'LICENSE_FONT') ?? files.find((f) => /^licen[cs]e/i.test(f))
  return file && readFileSync(`${folder}/${file}`, 'utf8')
}
const all = new Map<string, string[]>() // tekst licencji i biblioteki, które go używają
const add = (name: string, text: string) => all.set(text.trim(), [...(all.get(text.trim()) ?? []), name])

// Lista jest z gotowej paczki, bo w node_modules leży głównie to, co służy do budowania. Czcionek i części natywnych tam nie widać.
const out = mkdtempSync(`${tmpdir()}/licencje-`)
execFileSync('npx', ['expo', 'export', '-p', 'ios', '-p', 'android', '-s', 'external', '--no-bytecode', '--output-dir', out], { stdio: 'inherit' })
const maps = globSync(`${out}/_expo/static/js/*/*.map`).map((file): { sections: { map: { sources: string[] } }[] } => JSON.parse(readFileSync(file, 'utf8')))
rmSync(out, { recursive: true })
const folders = new Set(['@expo-google-fonts/albert-sans', '@expo-google-fonts/barlow-condensed', '@expo-google-fonts/bebas-neue', 'react-native-gesture-handler', 'react-native-reanimated'].map((name) => inside + name))
for (const file of maps.flatMap((map) => map.sections).flatMap((section) => section.map.sources)) {
  const folder = /^\/(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file)
  if (folder) folders.add(folder[1])
}
// Tego nie ma w node_modules: mapa, części React Native w C++ i biblioteki z Androida.
const other = readFileSync('scripts/licenses.md', 'utf8')
for (const [, name, , text] of other.matchAll(/^### \[(.+?)\]\((.+?)\).*\n+```\n([^]*?)\n```/gm)) add(name, text)
for (const folder of [...folders].sort()) {
  const name = folder.slice(folder.lastIndexOf(inside) + inside.length)
  if (other.includes(`### [${name}]`)) continue
  // Część bibliotek Expo i React Native nie ma własnego pliku, tylko licencję całego projektu.
  const text = read(folder) ?? read(inside + (JSON.parse(readFileSync(`${folder}/package.json`, 'utf8')).repository.url.includes('/expo') ? 'expo' : 'react-native'))
  if (!text) throw new Error(`Brak licencji: ${name}`)
  add(name, text)
}
for (const name of ['hermes-engine', 'fresco']) add(name, read(`${inside}react-native`)!) // silnik JavaScriptu i obrazki na Androidzie leżą poza node_modules, a licencję mają tę samą
// Akapity osobno, bo iPhone nie narysuje jednego napisu na kilkanaście ekranów. Wiersze były łamane pod szeroki ekran.
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim().replace(/\s*\n\s*(?![*•\-\d(])/g, ' '))
writeFileSync('src/licenses.json', JSON.stringify([...all].map(([text, names]) => ({ names: [...new Set(names)].join(', '), text: paragraphs(text) })), null, 1) + '\n')
console.log(`${all.size} licencji`)
