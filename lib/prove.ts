import 'server-only'

// Le soluzioni delle prove, lette SOLO sul server.
//
// Oggi vivono nel frontmatter dei file MDX (le note scritte in Obsidian): è comodo per chi
// scrive la lezione, perché domanda e risposta stanno nello stesso posto. Il punto è che da
// qui non devono uscire: questo file ha "server-only" in cima, quindi se un componente del
// browser provasse a importarlo la build si fermerebbe con un errore, invece di spedire le
// soluzioni a tutte.
//
// Domani le stesse soluzioni staranno anche in lesson_secrets su Supabase (flag come hash
// bcrypt). Quando ci sono, vincono loro: vedi app/(riservata)/lezioni/azioni.ts.

import { caricaFileLezione } from './catalogo'
import { leggiProva, type SegretiProva } from './lezioni'

export async function segretiProva(modulo: string, lezione: string): Promise<SegretiProva | null> {
  const file = await caricaFileLezione(modulo, lezione)
  const frontmatter = (file?.frontmatter ?? {}) as Record<string, unknown>
  return leggiProva(frontmatter.prova)?.segreti ?? null
}
