import { NextResponse, type NextRequest } from 'next/server'
import { vetrinaAttiva } from '@/config/vetrina'
import { csp, INTESTAZIONI_SICUREZZA } from '@/lib/intestazioni'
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

// Aggiunge a una risposta le intestazioni di sicurezza (lib/intestazioni.ts).
//
// Il nonce c'è solo per le pagine generate a ogni richiesta. Le pagine pubbliche (landing,
// accedi, registrati, privacy) sono file già pronti, uguali per tutte: un nonce diverso a ogni
// richiesta le costringerebbe a essere ricostruite ogni volta, e si pagherebbe la lentezza
// proprio sulla pagina che vedono le persone che ancora non ci conoscono. Lì non c'è nessun
// contenuto scritto da utenti, quindi non c'è niente da iniettare: il rischio che la CSP con
// nonce eviterebbe non esiste su quelle pagine.
function conSicurezza(risposta: NextResponse, regole: string): NextResponse {
  risposta.headers.set('Content-Security-Policy', regole)
  for (const { key, value } of INTESTAZIONI_SICUREZZA) risposta.headers.set(key, value)
  return risposta
}

export async function proxy(richiesta: NextRequest) {
  // Senza configurazione di Supabase: in sviluppo si lascia passare tutto per poter guardare la grafica
  // (modalità vetrina, config/vetrina.ts); in produzione ci si blocca, invece di aprire le pagine riservate.
  const { pathname, search } = richiesta.nextUrl
  // Il nonce serve solo dove la pagina viene costruita su misura per chi la chiede.
  const nonce = inizia(pathname, PUBBLICHE) ? null : crypto.randomUUID().replace(/-/g, '')
  const regole = csp(nonce)

  if (!configSupabase()) {
    if (vetrinaAttiva(false)) {
      // Anche qui il nonce deve viaggiare sulla richiesta, altrimenti in modalità vetrina la
      // CSP bloccherebbe gli script di Next e sembrerebbe un guasto del sito.
      const intestazioni = new Headers(richiesta.headers)
      if (nonce) intestazioni.set('Content-Security-Policy', regole)
      return conSicurezza(NextResponse.next({ request: { headers: intestazioni } }), regole)
    }
    return conSicurezza(
      new NextResponse(MESSAGGIO_CONFIG_MANCANTE, {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      }),
      regole,
    )
  }

  // Il nonce viaggia anche sulla richiesta: è di lì che Next lo legge per i propri script.
  const { risposta, idUtente } = await aggiornaSessione(richiesta, nonce ? regole : null)

  if (!idUtente && !inizia(pathname, PUBBLICHE)) {
    const url = new URL('/accedi', richiesta.url)
    if (pathname !== '/') url.searchParams.set('da', pathname + search)
    return conSicurezza(redirectConCookie(risposta, url), regole)
  }

  if (idUtente && inizia(pathname, SOLO_OSPITI)) {
    return conSicurezza(redirectConCookie(risposta, new URL('/home', richiesta.url)), regole)
  }

  return conSicurezza(risposta, regole)
}

export const config = {
  // Tutte le pagine tranne i file statici, le immagini e il webhook di Stripe.
  //
  // IL WEBHOOK VA ESCLUSO, e non è un'ottimizzazione. Stripe non ha un account sul nostro
  // sito: passando di qui finirebbe nel ramo "non sei loggata" e si prenderebbe un redirect
  // ad /accedi al posto della risposta. Noi vedremmo pagamenti riusciti su Stripe e nessuna
  // socia sul sito, senza nessun errore da nessuna parte — il tipo di guasto che si scopre
  // dopo settimane. Chi lo protegge è la firma del messaggio, verificata nel route handler:
  // una difesa più adatta di un controllo di sessione, perché Stripe una sessione non ce
  // l'ha e non deve averla.
  matcher: [
    '/((?!api/stripe/webhook|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)',
  ],
}
