'use server'

// Iscrizione e annullamento agli eventi.
//
// Prima vivevano solo nella memoria del browser: l'iscrizione spariva ricaricando la pagina, e
// soprattutto il controllo dei posti lo faceva il browser, cioè la parte del sistema che
// chiunque può riscrivere dalla console.
//
// Ora decide il database. iscriviti_evento BLOCCA la riga dell'evento prima di contare i posti:
// senza quel blocco, due persone che cliccano nello stesso istante sull'ultimo posto entrano
// entrambe, perché tra il momento in cui si legge "c'è un posto" e quello in cui si scrive
// l'iscrizione il mondo è cambiato. Un controllo fatto nel browser non può nemmeno provarci.

import { verificaProfilo } from '@/lib/dal'
import { validaIscrizione } from '@/lib/eventi'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'
import { vetrinaAttiva } from '@/config/vetrina'

export type RispostaEvento = { ok: true } | { ok: false; messaggio: string }

const MESSAGGI: Record<string, string> = {
  non_autenticata: 'La sessione è scaduta: entra di nuovo e riprova.',
  dati_mancanti: 'Servono nome e cognome.',
  evento_inesistente: 'Questo evento non esiste più.',
  evento_gia_iniziato: 'L’evento è già iniziato: non si può più cambiare l’iscrizione.',
  posti_esauriti: 'Posti esauriti: qualcuna ha preso l’ultimo mentre compilavi.',
}

function messaggio(codice: unknown): string {
  return (typeof codice === 'string' && MESSAGGI[codice]) || 'Non è stato possibile completare l’operazione. Riprova.'
}

// Senza database (modalità vetrina in sviluppo) non c'è niente da salvare: la pagina continua
// a funzionare con i dati finti, come prima.
function senzaDatabase(): boolean {
  return vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()
}

export async function iscrivitiEvento(eventId: string, nome: string, cognome: string): Promise<RispostaEvento> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }

  // Le stesse regole del modulo, rifatte qui: quelle del browser si aggirano.
  const errori = validaIscrizione({ nome, cognome })
  const primo = Object.values(errori).find(Boolean)
  if (primo) return { ok: false, messaggio: primo }

  const supabase = await creaClientServer()
  const { data, error } = await supabase.rpc('iscriviti_evento', {
    p_event_id: eventId,
    p_nome: nome,
    p_cognome: cognome,
  })

  if (error) return { ok: false, messaggio: 'Non è stato possibile iscriverti. Riprova.' }
  const esito = (data ?? {}) as Record<string, unknown>
  if (esito.errore) return { ok: false, messaggio: messaggio(esito.errore) }

  return { ok: true }
}

export async function annullaIscrizioneEvento(eventId: string): Promise<RispostaEvento> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }

  const supabase = await creaClientServer()
  const { data, error } = await supabase.rpc('annulla_iscrizione', { p_event_id: eventId })

  if (error) return { ok: false, messaggio: 'Non è stato possibile annullare. Riprova.' }
  const esito = (data ?? {}) as Record<string, unknown>
  if (esito.errore) return { ok: false, messaggio: messaggio(esito.errore) }

  return { ok: true }
}
