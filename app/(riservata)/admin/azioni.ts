'use server'

// Area admin: creare e togliere eventi.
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

export async function creaEvento(_prima: StatoAdmin, dati: FormData): Promise<StatoAdmin> {
  await verificaAdmin() // manda alla Home chi non è admin, prima ancora di leggere il modulo
  if (senzaDatabase()) {
    return { messaggio: 'Modalità vetrina: senza Supabase non c’è nessuna tabella dove scrivere.' }
  }

  const valori: DatiNuovoEvento = {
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

  const supabase = await creaClientServer()

  // Gli slug dei moduli si rileggono dal database, non si prendono dal modulo: così "modulo" non
  // è un campo di testo libero verso una chiave esterna, ma una scelta fra quelli che esistono.
  const moduli = await supabase.from('modules').select('slug')
  const slugValidi = (moduli.data ?? []).map((m) => String(m.slug))

  // Le regole si riapplicano qui: quelle del browser servono a dare un messaggio gentile, non
  // a fermare chi manda la richiesta a mano.
  const errori = validaNuovoEvento(valori, slugValidi)
  if (Object.values(errori).some(Boolean)) return { errori }

  const online = valori.modalita === 'online'
  const sessione = valori.tipo === 'sessione_live'

  const { data, error } = await supabase
    .from('events')
    .insert({
      tipo: sessione ? 'sessione_live' : 'evento',
      module_slug: sessione ? valori.modulo : null,
      titolo: valori.titolo.trim(),
      tema: valori.tema,
      inizio: new Date(valori.inizio).toISOString(),
      durata_minuti: Number(valori.durataMinuti),
      modalita: valori.modalita,
      piattaforma: online ? valori.piattaforma : null,
      luogo: online ? null : valori.luogo.trim(),
      posti_totali: valori.postiTotali.trim() ? Number(valori.postiTotali) : null,
      descrizione: valori.descrizione.trim(),
      cosa_portare: righeInElenco(valori.cosaPortare),
      in_evidenza: valori.inEvidenza,
      pubblicato: true,
    })
    .select('id')
    .single()

  if (error || !data) {
    // Il messaggio di Postgres non si mostra così com'è: può raccontare la struttura del
    // database a chi non dovrebbe conoscerla.
    return { messaggio: 'Non è stato possibile salvare. Controlla i campi e riprova.' }
  }

  // Il link della call va in una tabella separata: il database lo mostrerà solo alle iscritte.
  // Se questa seconda scrittura fallisce l'evento resta, semplicemente senza link: meglio un
  // evento senza link che un errore che fa ricompilare tutto.
  const link = valori.linkCall.trim()
  if (online && link) {
    await supabase.from('event_private').upsert({ event_id: data.id, call_link: link })
  }

  revalidatePath(sessione ? '/lezioni' : '/eventi')
  revalidatePath('/admin')
  return { fatto: `${sessione ? 'Sessione live creata' : 'Evento creato'}: ${valori.titolo.trim()}` }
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
