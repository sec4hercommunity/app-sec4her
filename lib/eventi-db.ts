import 'server-only'

import { vetrinaAttiva } from '@/config/vetrina'
import { EVENTI_INIZIALI } from '@/data/eventi-mock'
import { SESSIONI_LIVE } from '@/data/lezioni-mock'
import { utenteCorrente } from '@/lib/dal'
import { PIATTAFORME, TEMI, type Evento, type Iscrizione, type Modalita, type Piattaforma, type Tema } from '@/lib/eventi'
import type { SessioneLive } from '@/lib/lezioni'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

// Gli eventi letti dal database, con le iscrizioni di chi sta guardando.
//
// COSA SA IL DATABASE E COSA NO
// Il NUMERO di iscritte è pubblico (vista event_counts); i NOMI no, e infatti le policy fanno
// vedere a ognuna solo le proprie righe di event_registrations. Il link della call sta in una
// tabella a parte (event_private) la cui policy lo mostra SOLO a chi è davvero iscritta: qui
// non c'è niente da nascondere nell'HTML, perché per chi non è iscritta il link non arriva
// proprio. È la differenza tra nascondere e proteggere, che è poi l'argomento della prima
// lezione del modulo 2.

export type EventiCaricati = {
  eventi: Evento[]
  iscrizioni: Record<string, Iscrizione>
  // true = stai guardando i dati finti di data/eventi-mock.ts, non il database.
  finti: boolean
}

const IN_SVILUPPO = process.env.NODE_ENV !== 'production'

function testo(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max) : ''
}

function tema(v: unknown): Tema | undefined {
  return typeof v === 'string' && v in TEMI ? (v as Tema) : undefined
}

function piattaforma(v: unknown): Piattaforma | undefined {
  return typeof v === 'string' && v in PIATTAFORME ? (v as Piattaforma) : undefined
}

function elenco(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 20) : []
}

// Una riga della tabella events → l'Evento che conoscono le pagine.
// Il tipo Evento vuole un tema: le righe senza tema valido vengono scartate invece di
// inventarne uno, così un dato sbagliato si nota subito al posto di travestirsi da "web".
function daRiga(r: Record<string, unknown>, iscritte: number): Evento | null {
  const t = tema(r.tema)
  const modalita: Modalita = r.modalita === 'presenza' ? 'presenza' : 'online'
  if (!t || typeof r.id !== 'string' || typeof r.inizio !== 'string') return null

  // event_private arriva solo se la policy ce lo lascia vedere, cioè solo se siamo iscritte.
  const privato = Array.isArray(r.event_private) ? r.event_private[0] : r.event_private
  const link = testo((privato as Record<string, unknown> | null)?.call_link, 500)

  return {
    id: r.id,
    titolo: testo(r.titolo, 140),
    tema: t,
    inizio: r.inizio,
    durataMinuti: typeof r.durata_minuti === 'number' ? r.durata_minuti : 60,
    modalita,
    descrizione: testo(r.descrizione, 2000),
    cosaPortare: elenco(r.cosa_portare),
    piattaforma: modalita === 'online' ? piattaforma(r.piattaforma) : undefined,
    linkCall: link || undefined,
    luogo: modalita === 'presenza' ? testo(r.luogo) || undefined : undefined,
    postiTotali: typeof r.posti_totali === 'number' ? r.posti_totali : undefined,
    // iscritte = le ALTRE: l'utente attuale la aggiunge la pagina, se è iscritta.
    iscritte,
    inEvidenza: r.in_evidenza === true,
  }
}

// I dati finti, usati SOLO in sviluppo (mai in produzione: là vuoto vuol dire vuoto).
const FINTI: EventiCaricati = { eventi: EVENTI_INIZIALI, iscrizioni: {}, finti: true }
const VUOTI: EventiCaricati = { eventi: [], iscrizioni: {}, finti: false }

// Le colonne che servono a ricostruire un Evento. event_private arriva solo se la policy ce lo
// lascia vedere, cioè solo se siamo iscritte: non è nascosto, proprio non viene.
const COLONNE =
  'id, titolo, tema, inizio, durata_minuti, modalita, piattaforma, luogo, posti_totali, descrizione, cosa_portare, in_evidenza, module_slug, event_private(call_link)'

// La lettura vera, condivisa da eventi e sessioni live: cambia solo il "tipo" nella tabella.
// Restituisce null quando non c'è niente da mostrare (errore, nessuna sessione, nessuna loggata):
// decide chi chiama se ripiegare sui dati finti o lasciare la pagina vuota.
async function leggiEventi(tipo: 'evento' | 'sessione_live') {
  const utente = await utenteCorrente()
  if (!utente) return null

  const supabase = await creaClientServer()

  const [righe, conteggi, mie] = await Promise.all([
    supabase.from('events').select(COLONNE).eq('tipo', tipo).order('inizio'),
    supabase.from('event_counts').select('event_id, iscritte'),
    supabase.from('event_registrations').select('event_id, nome, cognome').eq('user_id', utente.id),
  ])

  if (righe.error || !righe.data || righe.data.length === 0) return null

  const iscritte = new Map<string, number>()
  for (const c of conteggi.data ?? []) {
    if (typeof c.event_id === 'string' && typeof c.iscritte === 'number') iscritte.set(c.event_id, c.iscritte)
  }

  const iscrizioni: Record<string, Iscrizione> = {}
  for (const r of mie.data ?? []) {
    if (typeof r.event_id === 'string') {
      iscrizioni[r.event_id] = { nome: testo(r.nome, 60), cognome: testo(r.cognome, 60) }
    }
  }

  // Il conteggio pubblico comprende anche me: la pagina mi riaggiunge, quindi qui mi tolgo una
  // volta, altrimenti risulterei iscritta due volte.
  const altre = (id: string) => Math.max(0, (iscritte.get(id) ?? 0) - (iscrizioni[id] ? 1 : 0))

  return { righe: righe.data as unknown as Record<string, unknown>[], iscrizioni, altre }
}

export async function caricaEventi(tipo: 'evento' | 'sessione_live' = 'evento'): Promise<EventiCaricati> {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return FINTI

  const lette = await leggiEventi(tipo)
  // Se la lettura fallisce si mostra la pagina vuota, non i dati finti: in produzione un
  // evento inventato è peggio di nessun evento.
  if (!lette) return IN_SVILUPPO ? FINTI : VUOTI

  const eventi = lette.righe
    .map((r) => daRiga(r, lette.altre(String(r.id))))
    .filter((e): e is Evento => e !== null)

  return { eventi, iscrizioni: lette.iscrizioni, finti: false }
}

// ---- Sessioni live ----
// Stessa tabella degli eventi, "tipo" diverso: una sessione live è un evento legato a un modulo
// del percorso (module_slug). Le lezioni la indicano con "sessioneLive" nel frontmatter, usando
// l'id della riga: finché le sessioni restano finte quell'id è quello di data/lezioni-mock.ts.

export type SessioniCaricate = {
  sessioni: SessioneLive[]
  iscrizioni: Record<string, Iscrizione>
  finti: boolean
}

const SESSIONI_FINTE: SessioniCaricate = { sessioni: SESSIONI_LIVE, iscrizioni: {}, finti: true }
const SESSIONI_VUOTE: SessioniCaricate = { sessioni: [], iscrizioni: {}, finti: false }

export async function caricaSessioniLive(): Promise<SessioniCaricate> {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return SESSIONI_FINTE

  const lette = await leggiEventi('sessione_live')
  if (!lette) return IN_SVILUPPO ? SESSIONI_FINTE : SESSIONI_VUOTE

  const sessioni = lette.righe
    .map((r) => {
      const evento = daRiga(r, lette.altre(String(r.id)))
      // Una sessione senza modulo non saprebbe dove comparire: si scarta, invece di
      // attaccarla al primo modulo che capita.
      if (!evento || typeof r.module_slug !== 'string' || !r.module_slug) return null
      return { ...evento, modulo: r.module_slug }
    })
    .filter((s): s is SessioneLive => s !== null)

  if (sessioni.length === 0) return IN_SVILUPPO ? SESSIONI_FINTE : SESSIONI_VUOTE
  return { sessioni, iscrizioni: lette.iscrizioni, finti: false }
}
