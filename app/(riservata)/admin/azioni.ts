'use server'

// Area admin: creare, correggere e togliere eventi e sessioni live.
//
// PERCHÉ ESISTE
// Finora, per mettere un evento vero sul sito, bisognava aprire il pannello di Supabase e
// scrivere a mano in una tabella. Funziona, ma è il modo migliore per sbagliare una colonna
// alle undici di sera — e soprattutto non è una cosa che si possa chiedere a chi non ha scritto
// il database. Un sito che non si può aggiornare dal sito non è finito.
//
// CHI DECIDE CHE SEI ADMIN
// Non questo file: il database. verificaAdmin() legge il ruolo dalla tabella profiles (mai da
// qualcosa mandato dal browser) e, anche se qualcuno aggirasse quel controllo, le policy RLS di
// events pretendono comunque is_admin(). Due serrature sulla stessa porta, di proposito: questa
// è l'unica parte del sito dove una persona scrive cose che tutte le altre vedranno.

import { revalidatePath } from 'next/cache'
import { vetrinaAttiva } from '@/config/vetrina'
import { verificaAdmin } from '@/lib/dal'
import { righeInElenco, validaNuovoEvento, type DatiNuovoEvento } from '@/lib/eventi'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

export type StatoAdmin = {
  errori?: Partial<Record<keyof DatiNuovoEvento, string>>
  messaggio?: string
  fatto?: string
}

// In modalità vetrina (sviluppo senza Supabase) non c'è nessuna tabella: meglio dirlo che fingere.
function senzaDatabase(): boolean {
  return vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()
}

function campo(dati: FormData, nome: string): string {
  const v = dati.get(nome)
  return typeof v === 'string' ? v : ''
}

// Il modulo arrivato dal browser, letto campo per campo. Non ci si fida dei nomi: quello che non
// c'è diventa stringa vuota, e la validazione decide dopo.
function leggiModulo(dati: FormData): DatiNuovoEvento {
  return {
    tipo: campo(dati, 'tipo'),
    modulo: campo(dati, 'modulo'),
    titolo: campo(dati, 'titolo'),
    tema: campo(dati, 'tema'),
    inizio: campo(dati, 'inizio'),
    durataMinuti: campo(dati, 'durataMinuti'),
    modalita: campo(dati, 'modalita'),
    piattaforma: campo(dati, 'piattaforma'),
    linkCall: campo(dati, 'linkCall'),
    luogo: campo(dati, 'luogo'),
    postiTotali: campo(dati, 'postiTotali'),
    descrizione: campo(dati, 'descrizione'),
    cosaPortare: campo(dati, 'cosaPortare'),
    inEvidenza: dati.get('inEvidenza') === 'on',
  }
}

// Le colonne della tabella, ricavate dai campi del modulo. Una sola volta, perché creare e
// correggere devono scrivere esattamente le stesse cose: due copie divergono sempre.
function colonne(v: DatiNuovoEvento) {
  const online = v.modalita === 'online'
  const sessione = v.tipo === 'sessione_live'
  return {
    tipo: sessione ? 'sessione_live' : 'evento',
    module_slug: sessione ? v.modulo : null,
    titolo: v.titolo.trim(),
    tema: v.tema,
    // L'ora arriva da <input type="datetime-local">, cioè senza fuso: il browser di chi scrive la
    // interpreta come ora locale sua, e qui diventa un istante preciso (timestamptz).
    inizio: new Date(v.inizio).toISOString(),
    durata_minuti: Number(v.durataMinuti),
    modalita: v.modalita,
    piattaforma: online ? v.piattaforma : null,
    luogo: online ? null : v.luogo.trim(),
    posti_totali: v.postiTotali.trim() ? Number(v.postiTotali) : null,
    descrizione: v.descrizione.trim(),
    cosa_portare: righeInElenco(v.cosaPortare),
    in_evidenza: v.inEvidenza,
    pubblicato: true,
  }
}

// Il link della call vive in una tabella a parte: il database lo mostrerà solo alle iscritte.
// Campo svuotato = link tolto, e la riga sparisce invece di restare con una stringa vuota.
async function salvaLinkCall(
  supabase: Awaited<ReturnType<typeof creaClientServer>>,
  eventId: string,
  valori: DatiNuovoEvento,
) {
  const link = valori.modalita === 'online' ? valori.linkCall.trim() : ''
  if (link) await supabase.from('event_private').upsert({ event_id: eventId, call_link: link })
  else await supabase.from('event_private').delete().eq('event_id', eventId)
}

// Controlli comuni a creazione e correzione: sei admin, c'è un database, i campi tengono.
// Restituisce o l'errore da mostrare, o i valori buoni insieme al client già pronto.
async function controlla(dati: FormData) {
  await verificaAdmin() // manda alla Home chi non è admin, prima ancora di leggere il modulo
  if (senzaDatabase()) {
    return { stato: { messaggio: 'Modalità vetrina: senza Supabase non c’è nessuna tabella dove scrivere.' } }
  }

  const valori = leggiModulo(dati)
  const supabase = await creaClientServer()

  // Gli slug dei moduli si rileggono dal database, non si prendono dal modulo: così "modulo" non
  // è un campo di testo libero verso una chiave esterna, ma una scelta fra quelli che esistono.
  const moduli = await supabase.from('modules').select('slug')
  const slugValidi = (moduli.data ?? []).map((m) => String(m.slug))

  // Le regole si riapplicano qui: quelle del browser servono a dare un messaggio gentile, non
  // a fermare chi manda la richiesta a mano.
  const errori = validaNuovoEvento(valori, slugValidi)
  if (Object.values(errori).some(Boolean)) return { stato: { errori } }

  return { valori, supabase }
}

export async function creaEvento(_prima: StatoAdmin, dati: FormData): Promise<StatoAdmin> {
  const c = await controlla(dati)
  if (c.stato) return c.stato
  const { valori, supabase } = c

  const { data, error } = await supabase.from('events').insert(colonne(valori)).select('id').single()

  if (error || !data) {
    // Il messaggio di Postgres non si mostra così com'è: può raccontare la struttura del
    // database a chi non dovrebbe conoscerla.
    return { messaggio: 'Non è stato possibile salvare. Controlla i campi e riprova.' }
  }

  // Se questa seconda scrittura fallisce l'evento resta, semplicemente senza link: meglio un
  // evento senza link che un errore che fa ricompilare tutto.
  await salvaLinkCall(supabase, data.id, valori)

  const sessione = valori.tipo === 'sessione_live'
  revalidatePath(sessione ? '/lezioni' : '/eventi')
  revalidatePath('/admin')
  return { fatto: `${sessione ? 'Sessione live creata' : 'Evento creato'}: ${valori.titolo.trim()}` }
}

// Correggere un evento che esiste già.
//
// PERCHÉ SERVE: il link della call spesso si crea dopo, l'orario cambia, un posto si aggiunge.
// Senza questa, l'unico modo sarebbe cancellare e rifare — e cancellare porta via le iscrizioni
// di chi ci contava. Chi si era prenotata resta prenotata: cambia l'evento, non chi c'è.
export async function modificaEvento(id: string, _prima: StatoAdmin, dati: FormData): Promise<StatoAdmin> {
  const c = await controlla(dati)
  if (c.stato) return c.stato
  const { valori, supabase } = c

  // Il filtro "eq" dice quale riga; a dire se possiamo toccarla è la policy RLS, non questa riga.
  const { error } = await supabase.from('events').update(colonne(valori)).eq('id', id)
  if (error) return { messaggio: 'Non è stato possibile salvare. Controlla i campi e riprova.' }

  await salvaLinkCall(supabase, id, valori)

  revalidatePath(valori.tipo === 'sessione_live' ? '/lezioni' : '/eventi')
  revalidatePath('/admin')
  revalidatePath(`/admin/evento/${id}`)
  return { fatto: `Salvato: ${valori.titolo.trim()}` }
}

export async function eliminaEvento(id: string): Promise<{ ok: boolean; messaggio?: string }> {
  await verificaAdmin()
  if (senzaDatabase()) return { ok: false, messaggio: 'Modalità vetrina: nessun database da cui togliere l’evento.' }

  const supabase = await creaClientServer()
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) return { ok: false, messaggio: 'Non è stato possibile eliminare l’evento.' }

  revalidatePath('/eventi')
  revalidatePath('/lezioni')
  revalidatePath('/admin')
  return { ok: true }
}
