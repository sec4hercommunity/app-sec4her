import 'server-only'

import { vetrinaAttiva } from '@/config/vetrina'
import { EVENTI_INIZIALI } from '@/data/eventi-mock'
import { utenteCorrente } from '@/lib/dal'
import { PIATTAFORME, TEMI, type Evento, type Iscrizione, type Modalita, type Piattaforma, type Tema } from '@/lib/eventi'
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

export async function caricaEventi(tipo: 'evento' | 'sessione_live' = 'evento'): Promise<EventiCaricati> {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return FINTI

  const utente = await utenteCorrente()
  if (!utente) return VUOTI

  const supabase = await creaClientServer()

  const [righe, conteggi, mie] = await Promise.all([
    supabase
      .from('events')
      .select(
        'id, titolo, tema, inizio, durata_minuti, modalita, piattaforma, luogo, posti_totali, descrizione, cosa_portare, in_evidenza, event_private(call_link)',
      )
      .eq('tipo', tipo)
      .order('inizio'),
    supabase.from('event_counts').select('event_id, iscritte'),
    supabase.from('event_registrations').select('event_id, nome, cognome').eq('user_id', utente.id),
  ])

  // Se la lettura fallisce si mostra la pagina vuota, non i dati finti: in produzione un
  // evento inventato è peggio di nessun evento.
  if (righe.error || !righe.data) return IN_SVILUPPO ? FINTI : VUOTI
  if (righe.data.length === 0) return IN_SVILUPPO ? FINTI : VUOTI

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

  const eventi = righe.data
    .map((r) => {
      const totale = iscritte.get(r.id as string) ?? 0
      // Il conteggio pubblico comprende anche me: la pagina mi riaggiunge, quindi qui mi tolgo
      // una volta, altrimenti risulterei iscritta due volte.
      return daRiga(r as Record<string, unknown>, Math.max(0, totale - (iscrizioni[r.id as string] ? 1 : 0)))
    })
    .filter((e): e is Evento => e !== null)

  return { eventi, iscrizioni, finti: false }
}
