'use server'

// Modifica del proprio profilo (fase B2). Gira SUL SERVER.
//
// Tre difese sovrapposte, perché una sola non basta mai:
//   1. qui: si riverificano la sessione e i campi (i controlli del browser si aggirano);
//   2. RLS: la policy "profili: modifico solo il mio" lascia toccare soltanto la propria riga;
//   3. permessi per colonna: ruolo, membership_status e stripe_customer_id non sono scrivibili
//      dal ruolo "authenticated", quindi nemmeno un bug di questo file potrebbe regalare privilegi.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { vetrinaAttiva } from '@/config/vetrina'
import { verificaProfilo } from '@/lib/dal'
import { configSupabase, urlSito } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'
import { validaCognome, validaEmail, validaNome } from '@/lib/validazione'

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

/* -------------------------------------------------------------------------- */
/* CAMBIO DELL'INDIRIZZO EMAIL                                                 */
/* -------------------------------------------------------------------------- */

// L'email non è un dato come gli altri: è la chiave di riserva dell'account, perché chi la
// controlla può chiedere "password dimenticata" e entrare. Cambiarla è quindi il gesto più
// pericoloso della pagina, più della cancellazione: cancellare chiude la porta, spostare l'email
// la consegna a qualcun altro.
//
// Per questo: si chiede la PASSWORD (un computer lasciato aperto non deve bastare), e il
// cambio non è immediato. Supabase manda una conferma a ENTRAMBI gli indirizzi — quello vecchio
// e quello nuovo (double_confirm_changes in supabase/config.jsonc): finché non si clicca su
// tutti e due, l'email resta quella di prima. Così, se qualcuno ci provasse, la proprietaria
// se ne accorge da un'email che non ha chiesto, e senza il suo clic non succede niente.
export async function cambiaEmail(_prima: StatoProfilo, dati: FormData): Promise<StatoProfilo> {
  if (vetrinaAttiva(Boolean(configSupabase()))) {
    return { messaggio: 'Modalità vetrina: senza Supabase non c’è nessun account da modificare.' }
  }

  const utente = await verificaProfilo()
  const nuova = campo(dati, 'email').trim().toLowerCase()
  const password = campo(dati, 'password')

  const erroreEmail = validaEmail(nuova)
  if (erroreEmail) return { errori: { email: erroreEmail } }
  if (nuova === utente.email.toLowerCase()) {
    return { errori: { email: 'È già il tuo indirizzo attuale.' } }
  }
  if (!password) return { errori: { password: 'Inserisci la password per confermare.' } }

  const supabase = await creaClientServer()

  // Si riverifica la password, come per la cancellazione. Il messaggio non dice altro.
  const { error: erroreAccesso } = await supabase.auth.signInWithPassword({ email: utente.email, password })
  if (erroreAccesso) return { errori: { password: 'Password non corretta.' } }

  const { error } = await supabase.auth.updateUser(
    { email: nuova },
    { emailRedirectTo: `${urlSito()}/auth/conferma?prossima=/profilo` },
  )

  // L'errore non si riporta parola per parola: direbbe se quell'indirizzo è già registrato,
  // cioè permetterebbe di scoprire chi è iscritta provando indirizzi a caso.
  if (error) return { messaggio: 'Non è stato possibile avviare il cambio. Riprova più tardi.' }

  return { fatto: true }
}

/* -------------------------------------------------------------------------- */
/* CANCELLAZIONE DELL'ACCOUNT — GDPR art. 17                                   */
/* -------------------------------------------------------------------------- */

// Chi si iscrive ha il diritto di andarsene e di portarsi via i propri dati. Non è una
// cortesia: è il Regolamento europeo, e un sito che raccoglie nome, cognome ed email senza
// questo bottone non è in regola. Per noi sarebbe anche la contraddizione più facile da notare.
//
// Si chiede la PASSWORD, non una spunta. Un computer lasciato aperto e una persona di passaggio
// bastano a cancellare un account altrui: la password è la sola prova che a chiedere sia
// davvero la proprietaria. È la stessa ragione per cui i cambi importanti la richiedono sempre.
export async function cancellaAccount(_prima: StatoProfilo, dati: FormData): Promise<StatoProfilo> {
  if (vetrinaAttiva(Boolean(configSupabase()))) {
    return { messaggio: 'Modalità vetrina: senza Supabase non esistono account da cancellare.' }
  }

  const utente = await verificaProfilo()
  const password = campo(dati, 'password')
  if (!password) return { errori: { password: 'Inserisci la password per confermare.' } }

  const supabase = await creaClientServer()

  // Si riverifica la password prima di fare una cosa irreversibile. Il messaggio d'errore non
  // dice nient'altro: anche qui non si rivela niente a chi sta provando a indovinare.
  const { error: erroreAccesso } = await supabase.auth.signInWithPassword({ email: utente.email, password })
  if (erroreAccesso) return { errori: { password: 'Password non corretta.' } }

  const { data, error } = await supabase.rpc('cancella_il_mio_account')
  const esito = (data ?? {}) as Record<string, unknown>
  if (error || esito.errore) {
    return { messaggio: 'Non è stato possibile cancellare l’account. Riprova, o scrivici.' }
  }

  // L'account non esiste più: il cookie rimasto nel browser non vale niente, ma si toglie
  // lo stesso invece di lasciarlo scadere da solo.
  await supabase.auth.signOut()
  redirect('/?addio=1')
}
