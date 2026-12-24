import { NextResponse, type NextRequest } from 'next/server'
import { vetrinaAttiva } from '@/config/vetrina'
import { configSupabase, MESSAGGIO_CONFIG_MANCANTE } from '@/lib/supabase/config'
import { aggiornaSessione, redirectConCookie } from '@/lib/supabase/proxy'

// Proxy di Next.js 16 (l'ex "middleware"): gira PRIMA di ogni pagina.
// 1. Rinnova la sessione Supabase nei cookie.
// 2. Controllo "ottimistico": chi non è loggata e apre una pagina riservata va ad /accedi?da=<pagina>;
//    chi è loggata e apre Accedi/Registrati va alla Home.
// ⚠️ Non è l'unica difesa: ogni pagina riservata ricontrolla la sessione sul server (lib/dal.ts).

// Pagine aperte a tutte (senza login). '/' è la landing: è la porta d'ingresso del sito,
// e deve potersi mandare a chiunque. Attenzione: qui '/' vale solo per la radice esatta,
// non per tutto il sito — vedi inizia().
const PUBBLICHE = ['/', '/accedi', '/registrati', '/password-dimenticata', '/auth', '/privacy']
// Pagine solo per chi NON è loggata (le altre vengono mandate alla Home).
// La landing è fra queste: chi è già entrata ha una sua home, non deve rileggere la vetrina.
const SOLO_OSPITI = ['/', '/accedi', '/registrati', '/password-dimenticata']

// Confronto per percorso intero, non per prefisso di testo: '/accedi' copre anche
// '/accedi/qualcosa' ma non '/accediamo'. Con '/' in elenco si ottiene la sola radice,
// perché nessun percorso vero comincia con '//'.
function inizia(percorso: string, elenco: string[]) {
  return elenco.some((p) => percorso === p || percorso.startsWith(`${p}/`))
}

export async function proxy(richiesta: NextRequest) {
  // Senza configurazione di Supabase: in sviluppo si lascia passare tutto per poter guardare la grafica
  // (modalità vetrina, config/vetrina.ts); in produzione ci si blocca, invece di aprire le pagine riservate.
  if (!configSupabase()) {
    if (vetrinaAttiva(false)) return NextResponse.next({ request: richiesta })
    return new NextResponse(MESSAGGIO_CONFIG_MANCANTE, { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }

  const { risposta, idUtente } = await aggiornaSessione(richiesta)
  const { pathname, search } = richiesta.nextUrl

  if (!idUtente && !inizia(pathname, PUBBLICHE)) {
    const url = new URL('/accedi', richiesta.url)
    if (pathname !== '/') url.searchParams.set('da', pathname + search)
    return redirectConCookie(risposta, url)
  }

  if (idUtente && inizia(pathname, SOLO_OSPITI)) {
    return redirectConCookie(risposta, new URL('/home', richiesta.url))
  }

  return risposta
}

export const config = {
  // Tutte le pagine tranne i file statici e le immagini.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)'],
}
