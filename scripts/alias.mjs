// Fa capire a Node gli import "@/..." del progetto.
//
// Nel codice dell'app si scrive `import { X } from '@/lib/lezioni'`: la scorciatoia "@/" la
// risolve Next.js (è configurata in tsconfig.json), ma Node da solo non la conosce. Senza
// questo file, uno script lanciato a mano con `node` si fermerebbe subito con
// "Cannot find module '@/lib/lezioni'".
//
// Si usa così:
//   node --experimental-strip-types --import ./scripts/alias.mjs scripts/<nome>.ts
//
// Serve a tenere gli script fuori dall'app ma capaci di usarne il codice vero: la verifica di
// una prova, le regole di validazione… invece di riscriverle e vederle poi divergere.

import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RADICE = pathToFileURL(`${process.cwd()}/`).href

// Negli import del progetto l'estensione non si scrive ("@/lib/lezioni"): va rimessa qui.
const ESTENSIONI = ['.ts', '.tsx', '.mts', '.mjs', '.js', '/index.ts', '/index.tsx']

function conEstensione(url) {
  if (existsSync(fileURLToPath(url))) return url
  for (const est of ESTENSIONI) {
    const tentativo = url + est
    if (existsSync(fileURLToPath(tentativo))) return tentativo
  }
  return url // lascia che sia Node a dare l'errore, con il suo messaggio
}

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      return next(conEstensione(new URL(specifier.slice(2), RADICE).href), context)
    }
    return next(specifier, context)
  },
})
