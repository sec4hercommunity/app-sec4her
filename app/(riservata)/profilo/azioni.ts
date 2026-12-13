'use server'

// Modifica del proprio profilo (fase B2). Gira SUL SERVER.
//
// Tre difese sovrapposte, perché una sola non basta mai:
//   1. qui: si riverificano la sessione e i campi (i controlli del browser si aggirano);
//   2. RLS: la policy "profili: modifico solo il mio" lascia toccare soltanto la propria riga;
//   3. permessi per colonna: ruolo, membership_status e stripe_customer_id non sono scrivibili
//      dal ruolo "authenticated", quindi nemmeno un bug di questo file potrebbe regalare privilegi.

import { revalidatePath } from 'next/cache'
import { vetrinaAttiva } from '@/config/vetrina'
import { verificaProfilo } from '@/lib/dal'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'
import { validaCognome, validaNome } from '@/lib/validazione'

export type StatoProfilo = {
  errori?: Record<string, string>
  messaggio?: string
  fatto?: boolean
}

function campo(dati: FormData, nome: string): string {
  const v = dati.get(nome)
  return typeof v === 'string' ? v : ''
}

export async function aggiornaProfilo(_prima: StatoProfilo, dati: FormData): Promise<StatoProfilo> {
  if (vetrinaAttiva(Boolean(configSupabase()))) {
    return { messaggio: 'Modalità vetrina: senza Supabase non c’è niente da salvare. Vedi docs/SUPABASE-SETUP.md.' }
  }

  // Chi sei lo decide il server: l'id NON arriva dal modulo, si legge dalla sessione verificata.
  const utente = await verificaProfilo()

  const nome = campo(dati, 'nome').trim()
  const cognome = campo(dati, 'cognome').trim()
  const errori = Object.fromEntries(
    Object.entries({ nome: validaNome(nome), cognome: validaCognome(cognome) }).filter(([, v]) => v),
  )
  if (Object.keys(errori).length) return { errori }

  const supabase = await creaClientServer()
  const { error } = await supabase
    .from('profiles')
    .update({ nome: nome.slice(0, 60), cognome: cognome.slice(0, 60) })
    .eq('id', utente.id)

  if (error) return { messaggio: 'Non è stato possibile salvare. Riprova più tardi.' }

  // Il nome compare nell'header e nei moduli: si ricaricano le pagine riservate.
  revalidatePath('/', 'layout')
  return { fatto: true }
}
