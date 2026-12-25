import { writeFileSync } from 'node:fs'
import { EN } from '../src/en.ts'
import { PRIVACY, PRIVACY_DATE } from '../src/privacy.ts'

const version = (lang: 'en' | 'pl', title: string) => {
  const say = (text: keyof typeof EN) => (lang === 'pl' ? text : EN[text])
  return `<article lang="${lang}" id="${lang}">
<h1>${title}</h1>
${PRIVACY.map(([title, text]) => `<h2>${say(title)}</h2>\n<p>${say(text)}</p>`).join('\n')}
<small>${say('Obowiązuje od')} ${say(PRIVACY_DATE)}</small>
</article>`
}
writeFileSync('privacy.html', `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacy – Grand Favor</title>
<style>body{margin:0 auto;max-width:40rem;padding:2rem 1.5rem 4rem;font:1.0625rem/1.6 system-ui,sans-serif;background:#1e1e2c;color:#f4f3f8}a{color:#ff86ae}h2{margin:2rem 0 .25rem;font-size:1.125rem}p{margin:0}p,small{color:#b9b7c8}small{display:block;margin:2rem 0 4rem}</style>
<nav><a href="#en">English</a> · <a href="#pl">Polski</a></nav>
${version('en', 'Privacy in Grand Favor')}
${version('pl', 'Prywatność w Grand Favor')}
</html>
`)
