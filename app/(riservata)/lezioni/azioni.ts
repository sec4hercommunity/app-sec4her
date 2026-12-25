'use server'

// Correzione delle prove delle lezioni: quiz e flag.
//
// Prima queste due verifiche avvenivano nel browser, con le soluzioni scritte nel frontmatter
// della lezione. Significava che la risposta giusta e la flag arrivavano nella pagina, e che
// una sola richiesta a /lezioni consegnava le soluzioni di TUTTO il catalogo: con un account
// gratuito, cioè con niente, ogni sfida era già risolta.
//
// Adesso il browser manda le risposte e riceve indietro solo l'esito. Le soluzioni non
// lasciano mai il server, da nessuna delle due strade:
//
//   1. Supabase, se la lezione è già caricata nel database: la funzione verifica_quiz /
//      verifica_flag corregge dentro Postgres, assegna gli XP una volta sola e frena oltre
//      10 tentativi al minuto. La flag è un hash bcrypt: nemmeno aprendo il database si
//      risale alla flag.
//   2. Il frontmatter MDX, letto sul server, finché il database non è ancora popolato.
//
// La strada 2 non è un ripiego di comodo: senza, questa correzione non funzionerebbe finché
// le tabelle restano vuote, e intanto il buco resterebbe aperto. La correzione è comunque
// sul server in entrambi i casi — è quello che conta.

import { vetrinaAttiva } from '@/config/vetrina'
import { caricaCatalogo } from '@/lib/catalogo'
import { eSocia, verificaProfilo } from '@/lib/dal'
import { correggiQuiz, type EsitoQuiz, type Lezione } from '@/lib/lezioni'
import { segretiProva } from '@/lib/prove'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

export type RispostaQuiz =
  | { ok: true; esito: EsitoQuiz; spiegazioni: (string | null)[]; xp: number }
  | { ok: false; messaggio: string }

export type RispostaFlag =
  | { ok: true; superato: boolean; suggerimento: string | null; xp: number }
  | { ok: false; messaggio: string }

// I codici di errore delle funzioni SQL, tradotti per chi legge la pagina.
const MESSAGGI: Record<string, string> = {
  non_autenticata: 'La sessione è scaduta: entra di nuovo e riprova.',
  lezione_bloccata: 'Questa lezione non è ancora sbloccata: completa prima la precedente.',
  troppi_tentativi: 'Troppi tentativi di fila. Aspetta un minuto e riprova: nessuna fretta.',
  serve_la_prova: 'Questa lezione ha una prova: va superata, non si può spuntare a mano.',
  lezione_inesistente: 'Lezione non trovata.',
}

function messaggio(codice: unknown): string {
  return (typeof codice === 'string' && MESSAGGI[codice]) || 'Non è stato possibile verificare la prova. Riprova.'
}

// Errori che NON devono far fallire la verifica: vogliono dire "il database non sa ancora
// niente di questa prova", quindi si passa al frontmatter.
const DA_IGNORARE = ['quiz_non_configurato', 'flag_non_configurata']

// La lezione dev'essere una del catalogo. I due parametri arrivano dal browser e finiscono in
// un import dinamico: senza questo controllo sarebbero un percorso scelto da chi chiama.
async function lezioneDelCatalogo(modulo: string, lezione: string): Promise<Lezione | null> {
  const moduli = await caricaCatalogo()
  const m = moduli.find((x) => x.slug === modulo)
  return m?.lezioni.find((x) => x.slug === lezione) ?? null
}

// L'id della lezione nel database, se c'è. null = tabella non popolata (o Supabase assente):
// si corregge col frontmatter.
async function idNelDatabase(modulo: string, lezione: string) {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return null
  const supabase = await creaClientServer()
  const { data } = await supabase
    .from('lessons')
    .select('id')
    .eq('module_slug', modulo)
    .eq('slug', lezione)
    .maybeSingle()
  const id = typeof data?.id === 'string' ? data.id : null
  return id ? { supabase, id } : null
}

// Il modulo è riservato alle socie e chi chiede non lo è?
//
// Chiudere la PAGINA e lasciare aperte queste azioni non sarebbe chiudere niente: una Server
// Action è un indirizzo come un altro, e chi sa di che lezione si tratta può chiamarla senza
// mai aprire la pagina. Un cancello che vale solo per chi entra dalla porta principale è un
// arredo, non un cancello.
async function chiusaPerTe(slugModulo: string): Promise<boolean> {
  const moduli = await caricaCatalogo()
  const m = moduli.find((x) => x.slug === slugModulo)
  if (m?.soloSocie !== true) return false
  return !eSocia(await verificaProfilo())
}

const SERVE_MEMBERSHIP = 'Questa lezione è riservata alle socie. Trovi tutto nella pagina Membership.'

// Le risposte arrivano dal browser: vanno trattate come testo qualunque, non come numeri.
function risposteValide(risposte: unknown, quante: number): number[] {
  const elenco = Array.isArray(risposte) ? risposte : []
  return Array.from({ length: quante }, (_, i) => {
    const r = elenco[i]
    return typeof r === 'number' && Number.isInteger(r) && r >= 0 && r < 50 ? r : -1
  })
}

/* -------------------------------------------------------------------------- */
/* QUIZ                                                                        */
/* -------------------------------------------------------------------------- */

export async function inviaQuiz(modulo: string, lezione: string, risposte: unknown): Promise<RispostaQuiz> {
  await verificaProfilo() // manda ad /accedi se la sessione non è valida
  if (await chiusaPerTe(modulo)) return { ok: false, messaggio: SERVE_MEMBERSHIP }

  const voce = await lezioneDelCatalogo(modulo, lezione)
  if (!voce || voce.prova?.tipo !== 'quiz') return { ok: false, messaggio: 'Questa lezione non ha un quiz.' }

  const date = risposteValide(risposte, voce.prova.domande.length)

  // 1. Il database, se conosce la lezione.
  const db = await idNelDatabase(modulo, lezione)
  if (db) {
    const { data, error } = await db.supabase.rpc('verifica_quiz', { p_lesson_id: db.id, p_risposte: date })
    const esito = (data ?? {}) as Record<string, unknown>
    if (!error && !esito.errore) {
      return {
        ok: true,
        esito: {
          superato: Boolean(esito.superato),
          giuste: Number(esito.giuste ?? 0),
          totale: Number(esito.totale ?? date.length),
          punteggio: Number(esito.punteggio ?? 0),
          esiti: Array.isArray(esito.esiti) ? esito.esiti.map(Boolean) : [],
        },
        spiegazioni: Array.isArray(esito.spiegazioni) ? esito.spiegazioni.map((s) => (typeof s === 'string' ? s : null)) : [],
        xp: voce.xp,
      }
    }
    if (!error && typeof esito.errore === 'string' && !DA_IGNORARE.includes(esito.errore)) {
      return { ok: false, messaggio: messaggio(esito.errore) }
    }
    // Altrimenti: la prova non è ancora nel database. Si continua col frontmatter.
  }

  // 2. Il frontmatter, letto sul server.
  const segreti = await segretiProva(modulo, lezione)
  if (segreti?.tipo !== 'quiz') return { ok: false, messaggio: 'Il quiz di questa lezione non è configurato.' }

  return {
    ok: true,
    esito: correggiQuiz(segreti, date),
    spiegazioni: segreti.spiegazioni,
    xp: voce.xp,
  }
}

/* -------------------------------------------------------------------------- */
/* FLAG                                                                        */
/* -------------------------------------------------------------------------- */

export async function inviaFlag(modulo: string, lezione: string, flag: unknown): Promise<RispostaFlag> {
  await verificaProfilo()
  if (await chiusaPerTe(modulo)) return { ok: false, messaggio: SERVE_MEMBERSHIP }

  const voce = await lezioneDelCatalogo(modulo, lezione)
  if (!voce || voce.prova?.tipo !== 'flag') return { ok: false, messaggio: 'Questa lezione non ha una flag.' }

  // Si taglia a una lunghezza ragionevole: una flag è corta, il resto è rumore.
  const inviata = (typeof flag === 'string' ? flag : '').trim().slice(0, 200)

  const db = await idNelDatabase(modulo, lezione)
  if (db) {
    const { data, error } = await db.supabase.rpc('verifica_flag', { p_lesson_id: db.id, p_flag: inviata })
    const esito = (data ?? {}) as Record<string, unknown>
    if (!error && !esito.errore) {
      return {
        ok: true,
        superato: Boolean(esito.superato),
        suggerimento: typeof esito.suggerimento === 'string' ? esito.suggerimento : null,
        xp: voce.xp,
      }
    }
    if (!error && typeof esito.errore === 'string' && !DA_IGNORARE.includes(esito.errore)) {
      return { ok: false, messaggio: messaggio(esito.errore) }
    }
  }

  const segreti = await segretiProva(modulo, lezione)
  if (segreti?.tipo !== 'flag') return { ok: false, messaggio: 'La flag di questa lezione non è configurata.' }

  const superato = inviata === segreti.flag.trim()
  return {
    ok: true,
    superato,
    // Il suggerimento si dà solo a chi ha sbagliato: a chi ha già risolto non serve.
    suggerimento: superato ? null : segreti.suggerimento,
    xp: voce.xp,
  }
}

/* -------------------------------------------------------------------------- */
/* LEZIONE SENZA PROVA: "segna come completata"                                */
/* -------------------------------------------------------------------------- */

export type RispostaCompletata = { ok: true; xp: number } | { ok: false; messaggio: string }

// Finché i progressi stavano nella memoria del browser, questo pulsante non doveva chiedere
// niente a nessuno: cambiava un valore in React. Ora che il percorso viene dal database deve
// passare dal server, altrimenti la spunta sparisce al primo ricaricamento.
//
// Chi decide resta il database: completa_lezione rifiuta se la lezione ha una prova (non si
// salta una prova spuntandola a mano) e se la lezione non è ancora sbloccata.
export async function completaLezione(modulo: string, lezione: string): Promise<RispostaCompletata> {
  await verificaProfilo()
  if (await chiusaPerTe(modulo)) return { ok: false, messaggio: SERVE_MEMBERSHIP }

  const voce = await lezioneDelCatalogo(modulo, lezione)
  if (!voce) return { ok: false, messaggio: 'Lezione non trovata.' }
  if (voce.prova) return { ok: false, messaggio: 'Questa lezione ha una prova: va superata, non si può spuntare a mano.' }

  const db = await idNelDatabase(modulo, lezione)
  // Senza database (vetrina, o tabelle non ancora caricate) non c'è niente da salvare: la
  // spunta resta nel browser, com'era prima. Meglio di un errore in faccia a chi studia.
  if (!db) return { ok: true, xp: voce.xp }

  const { data, error } = await db.supabase.rpc('completa_lezione', { p_lesson_id: db.id })
  const esito = (data ?? {}) as Record<string, unknown>
  if (error) return { ok: false, messaggio: 'Non è stato possibile salvare. Riprova.' }
  if (typeof esito.errore === 'string') return { ok: false, messaggio: messaggio(esito.errore) }

  return { ok: true, xp: voce.xp }
}
