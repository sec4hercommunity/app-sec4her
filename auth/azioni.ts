'use server'

// Azioni di autenticazione, eseguite SUL SERVER (Server Actions).
// Le password non passano mai dal nostro codice in chiaro verso un database nostro: le gestisce Supabase Auth
// (hash e sessioni). Ogni azione rifà sul server i controlli dei campi (quelli nel browser si possono aggirare)
// e i messaggi di errore non dicono se un'email è registrata o no (niente "enumerazione" degli account).

import { redirect } from 'next/navigation'
import { vetrinaAttiva } from '@/config/vetrina'
import { creaClientServer } from '@/lib/supabase/server'
import { configSupabase, urlSito } from '@/lib/supabase/config'
import { percorsoInterno, validaCognome, validaConferma, validaEmail, validaNome, validaPassword } from '@/lib/validazione'

export type StatoModulo = {
  errori?: Record<string, string>
  messaggio?: string // errore generale
  fatto?: boolean // operazione riuscita (es. email inviata)
}

function campo(dati: FormData, nome: string): string {
  const v = dati.get(nome)
  return typeof v === 'string' ? v : ''
}

// In modalità vetrina (SOLO sviluppo, senza Supabase) non esistono account: le azioni di login non possono
// funzionare. Invece di un errore del server si spiega cosa manca. In produzione questo non succede mai.
function senzaSupabase(): StatoModulo | null {
  if (!vetrinaAttiva(Boolean(configSupabase()))) return null
  return { messaggio: 'Modalità vetrina: Supabase non è configurato, quindi gli account non esistono ancora. Vedi docs/SUPABASE-SETUP.md.' }
}

function conErrori(errori: Record<string, string>): StatoModulo | null {
  const pieni = Object.fromEntries(Object.entries(errori).filter(([, v]) => v))
  return Object.keys(pieni).length ? { errori: pieni } : null
}

// ACCEDI: email + password. Dopo il login torna alla pagina richiesta (?da=), solo se interna al sito.
export async function accedi(_prima: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const vetrina = senzaSupabase()
  if (vetrina) return vetrina
  const email = campo(dati, 'email').trim().toLowerCase()
  const password = campo(dati, 'password')
  const invalido = conErrori({ email: validaEmail(email), password: validaPassword(password) })
  if (invalido) return invalido

  const supabase = await creaClientServer()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'email_not_confirmed') {
      return { messaggio: 'Devi ancora confermare la tua email: apri il link che ti abbiamo mandato.' }
    }
    if (error.status === 429) return { messaggio: 'Troppi tentativi. Riprova tra qualche minuto.' }
    return { messaggio: 'Email o password non corretti.' }
  }
  redirect(percorsoInterno(campo(dati, 'da')))
}

// REGISTRATI: crea l'account e manda l'email di conferma. Nome e cognome vanno nei dati dell'utente
// (con la Fase B2 finiranno anche nella tabella "profiles").
export async function registrati(_prima: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const vetrina = senzaSupabase()
  if (vetrina) return vetrina
  const nome = campo(dati, 'nome').trim()
  const cognome = campo(dati, 'cognome').trim()
  const email = campo(dati, 'email').trim().toLowerCase()
  const password = campo(dati, 'password')
  const invalido = conErrori({
    nome: validaNome(nome),
    cognome: validaCognome(cognome),
    email: validaEmail(email),
    password: validaPassword(password),
    conferma: validaConferma(password, campo(dati, 'conferma')),
  })
  if (invalido) return invalido

  const supabase = await creaClientServer()
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nome: nome.slice(0, 60), cognome: cognome.slice(0, 60) }, emailRedirectTo: `${urlSito()}/auth/conferma` },
  })
  if (error) {
    if (error.code === 'weak_password') return { errori: { password: 'Password troppo debole: usa lettere, numeri e simboli.' } }
    if (error.status === 429) return { messaggio: 'Troppi tentativi. Riprova tra qualche minuto.' }
    // Per un'email già registrata Supabase non dà errore (non rivela chi è iscritta): qui arrivano solo errori veri.
    return { messaggio: 'Non è stato possibile creare l’account. Riprova più tardi.' }
  }
  return { fatto: true }
}

// ESCI: chiude la sessione e torna ad Accedi.
export async function esci(): Promise<void> {
  if (senzaSupabase()) redirect('/accedi')
  const supabase = await creaClientServer()
  await supabase.auth.signOut()
  redirect('/accedi')
}

// PASSWORD DIMENTICATA: manda il link per sceglierne una nuova. La risposta è sempre la stessa,
// che l'email esista o no.
export async function richiediNuovaPassword(_prima: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const vetrina = senzaSupabase()
  if (vetrina) return vetrina
  const email = campo(dati, 'email').trim().toLowerCase()
  const invalido = conErrori({ email: validaEmail(email) })
  if (invalido) return invalido

  const supabase = await creaClientServer()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${urlSito()}/auth/conferma?prossima=/nuova-password`,
  })
  if (error?.status === 429) return { messaggio: 'Troppi tentativi. Riprova tra qualche minuto.' }
  return { fatto: true }
}

// NUOVA PASSWORD: dopo il link ricevuto per email (che apre una sessione temporanea).
export async function impostaNuovaPassword(_prima: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const vetrina = senzaSupabase()
  if (vetrina) return vetrina
  const password = campo(dati, 'password')
  const invalido = conErrori({ password: validaPassword(password), conferma: validaConferma(password, campo(dati, 'conferma')) })
  if (invalido) return invalido

  const supabase = await creaClientServer()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims?.sub) return { messaggio: 'Il link è scaduto: richiedine uno nuovo da “Password dimenticata”.' }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    if (error.code === 'same_password') return { errori: { password: 'Scegli una password diversa da quella di prima.' } }
    if (error.code === 'weak_password') return { errori: { password: 'Password troppo debole: usa lettere, numeri e simboli.' } }
    return { messaggio: 'Non è stato possibile cambiare la password. Riprova.' }
  }
  redirect('/home')
}
