import 'server-only'

import { redirect } from 'next/navigation'
import { cache } from 'react'
import { UTENTE_VETRINA, vetrinaAttiva } from '@/config/vetrina'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

// DATA ACCESS LAYER: l'unico posto dove si decide chi è l'utente. Si usa in OGNI pagina riservata,
// Server Action e Route Handler (proxy.ts è solo un primo filtro, non basta da solo).

export type UtenteSessione = {
  id: string
  email: string
  nome: string
  cognome: string
}

export type Ruolo = 'member' | 'admin'
export type Membership = 'none' | 'active' | 'past_due' | 'canceled'

// L'utente con i dati della tabella "profiles" (fase B2). "ruolo" e "membership" si leggono SEMPRE dal
// database, mai da qualcosa mandato dal browser: sono loro a dare vantaggi, quindi decide il server.
export type Profilo = UtenteSessione & {
  ruolo: Ruolo
  membership: Membership
  discordId: string | null
}

function testo(v: unknown): string {
  return typeof v === 'string' ? v.trim().slice(0, 60) : ''
}

// L'utente loggata, oppure null. "cache" = una sola verifica per richiesta, anche se chiamata più volte.
export const utenteCorrente = cache(async (): Promise<UtenteSessione | null> => {
  // Modalità vetrina (SOLO sviluppo, senza Supabase configurato): utente finta, per vedere la grafica.
  // In produzione vetrinaAttiva() è sempre false, quindi questo ramo non esiste.
  if (vetrinaAttiva(Boolean(configSupabase()))) return UTENTE_VETRINA

  const supabase = await creaClientServer()
  // getClaims() verifica la firma del token: non ci si fida del cookie così com'è.
  const { data, error } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (error || !claims?.sub) return null
  const meta = (claims.user_metadata ?? {}) as Record<string, unknown>
  return {
    id: claims.sub,
    email: testo(claims.email),
    nome: testo(meta.nome),
    cognome: testo(meta.cognome),
  }
})

// Come utenteCorrente, ma se non c'è nessuna loggata manda ad Accedi.
export async function verificaSessione(): Promise<UtenteSessione> {
  const utente = await utenteCorrente()
  if (!utente) redirect('/accedi')
  return utente
}

// Il profilo dell'utente loggata, letto dalla tabella "profiles" (fase B2).
// Se la riga non c'è ancora (migrazione non applicata, o trigger appena scattato) non si rompe niente:
// si ripiega sui dati dell'account, con i valori meno generosi possibili (member / none).
export const profiloCorrente = cache(async (): Promise<Profilo | null> => {
  const utente = await utenteCorrente()
  if (!utente) return null

  const ripiego: Profilo = { ...utente, ruolo: 'member', membership: 'none', discordId: null }
  if (vetrinaAttiva(Boolean(configSupabase()))) return ripiego

  const supabase = await creaClientServer()
  // L'RLS lascia leggere solo la propria riga: il filtro "eq" è una conferma, non la difesa.
  const { data, error } = await supabase
    .from('profiles')
    .select('nome, cognome, ruolo, membership_status, discord_id')
    .eq('id', utente.id)
    .maybeSingle()

  if (error || !data) return ripiego

  return {
    ...utente,
    // Nome e cognome della tabella vincono su quelli dell'account: sono quelli che l'utente può aggiornare.
    nome: testo(data.nome) || utente.nome,
    cognome: testo(data.cognome) || utente.cognome,
    ruolo: data.ruolo === 'admin' ? 'admin' : 'member',
    membership: (['active', 'past_due', 'canceled'] as const).find((s) => s === data.membership_status) ?? 'none',
    discordId: typeof data.discord_id === 'string' ? data.discord_id : null,
  }
})

// Come profiloCorrente, ma se non c'è nessuna loggata manda ad Accedi.
export async function verificaProfilo(): Promise<Profilo> {
  const profilo = await profiloCorrente()
  if (!profilo) redirect('/accedi')
  return profilo
}

// È socia? Lo dice membership_status, che arriva dalla tabella profiles — cioè dal webhook di
// Stripe, l'unico che può scriverlo. Le admin passano sempre: devono poter vedere quello che
// vedono le socie, altrimenti non potrebbero accorgersi che è rotto.
//
// Si usa SUL SERVER, per non costruire nemmeno la pagina. Usarlo nel browser per nascondere
// qualcosa sarebbe inutile: quello che il server ha già mandato è già in mano a chi guarda.
export function eSocia(profilo: Profilo): boolean {
  return profilo.membership === 'active' || profilo.ruolo === 'admin'
}

// Da usare nelle pagine e nelle azioni riservate alle admin: blocca sul SERVER, non nascondendo un pulsante.
export async function verificaAdmin(): Promise<Profilo> {
  const profilo = await verificaProfilo()
  if (profilo.ruolo !== 'admin') redirect('/home')
  return profilo
}
