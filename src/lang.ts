import { EN } from './en.ts'

export type Lang = 'en' | 'pl'
const KEY = 'grand-favor-jezyk'
/** Pierwszy znany język z listy telefonu, a gdy żadnego nie znamy, angielski. */
export const pickLang = (wanted: readonly string[]): Lang => wanted.map((one) => one.slice(0, 2).toLowerCase()).find((one): one is Lang => one === 'en' || one === 'pl') ?? 'en'

const phone = typeof window !== 'undefined' // testy działają bez telefonu, więc po angielsku
const saved = phone ? localStorage.getItem(KEY) : null
/** Język wybrany w profilu, '' = taki jak w telefonie. Siedzi w telefonie, a nie na koncie, bo działa też przed zalogowaniem. */
export const chosenLang: Lang | '' = saved === 'en' || saved === 'pl' ? saved : ''
export const lang: Lang = chosenLang || (phone ? pickLang(navigator.languages) : 'en')
/** Zapis dat i liczb, np. en-GB, gdy telefon podaje też kraj. */
export const locale = (phone && navigator.languages.find((one) => one.toLowerCase().startsWith(lang))) || (lang === 'pl' ? 'pl-PL' : 'en-US')
/** Potem apka musi wczytać się od nowa, bo część tekstów powstaje tylko raz, przy starcie. */
export const saveLang = (next: Lang | '') => (next ? localStorage.setItem(KEY, next) : localStorage.removeItem(KEY))

/** Tekst w języku apki. W kodzie są polskie, a angielskie w en.ts. {0}, {1}… to miejsca na wartości. */
export function tr(text: keyof typeof EN, ...values: (string | number)[]) {
  const said: string = lang === 'pl' ? text : EN[text]
  return values.length ? said.replace(/\{(\d)\}/g, (_, n) => String(values[Number(n)])) : said
}
