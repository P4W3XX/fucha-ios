import { writeFileSync } from 'node:fs'
import { PRIVACY, PRIVACY_DATE } from '../src/privacy.ts'

writeFileSync('privacy.html', `<!DOCTYPE html>
<html lang="pl">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prywatność – Grand Favor</title>
<style>body{margin:0 auto;max-width:40rem;padding:2rem 1.5rem 4rem;font:1.0625rem/1.6 system-ui,sans-serif;background:#1e1e2c;color:#f4f3f8}h2{margin:2rem 0 .25rem;font-size:1.125rem}p{margin:0}p,small{color:#b9b7c8}small{display:block;margin-top:2rem}</style>
<h1>Prywatność w Grand Favor</h1>
${PRIVACY.map(([title, text]) => `<h2>${title}</h2>\n<p>${text}</p>`).join('\n')}
<small>Obowiązuje od ${PRIVACY_DATE}</small>
</html>
`)
