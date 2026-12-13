// ⚠️ MODALITÀ VETRINA — SOLO PER LO SVILUPPO ⚠️
//
// A che serve: poter aprire e guardare TUTTA la grafica del sito anche quando Supabase non è ancora
// configurato (nessun .env.local). Senza questa modalità il proxy risponderebbe 503 su ogni pagina e non si
// vedrebbe niente: comodo per lavorare sulla grafica, o per chi clona il progetto la prima volta.
//
// Come funziona: se manca la configurazione di Supabase, in sviluppo le pagine riservate si aprono con
// un'utente FINTA (UTENTE_VETRINA) e in cima compare una barra d'avviso ben visibile. I dati restano quelli
// finti di `data/*-mock.ts`: non si legge e non si scrive niente su nessun database.
//
// ❗ SICUREZZA — in produzione NON esiste. Con NODE_ENV === 'production' (`next build` / `next start`, Vercel)
// `vetrinaAttiva()` restituisce SEMPRE false: se là manca la configurazione il sito si blocca con un errore,
// invece di aprire le pagine riservate a chiunque. È una scelta voluta: si "chiude in caso di guasto"
// (fail closed). Questa modalità non è un modo per entrare senza login: senza Supabase non esistono account,
// quindi non c'è nessun dato di nessuna utente da proteggere.

import type { UtenteSessione } from '@/lib/dal'

// true solo in sviluppo: in produzione la vetrina resta sempre spenta.
const IN_SVILUPPO = process.env.NODE_ENV !== 'production'

// L'utente finta usata per mostrare la grafica. L'id non è un uuid vero: così, se per sbaglio finisse in una
// query, il database lo rifiuterebbe invece di confonderlo con un'utente reale.
export const UTENTE_VETRINA: UtenteSessione = {
  id: 'vetrina-nessun-account',
  email: 'vetrina@sec4her.local',
  nome: 'Vetrina',
  cognome: 'Sec4Her',
}

// Vetrina attiva = siamo in sviluppo E manca la configurazione di Supabase.
// `configurato` arriva da configSupabase() (lib/supabase/config.ts), passato da chi chiama per non creare
// dipendenze circolari tra i due file.
export function vetrinaAttiva(configurato: boolean): boolean {
  return IN_SVILUPPO && !configurato
}
