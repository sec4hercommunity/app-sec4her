import 'server-only'

import { createClient } from '@supabase/supabase-js'
import { chiaveServizioSupabase } from '@/lib/stripe/config'
import { configSupabaseObbligatoria } from './config'

// ⚠️ IL CLIENT CHE PUÒ TUTTO ⚠️
//
// Questo client usa la chiave SEGRETA di Supabase. Non rispetta le regole RLS: per il database
// non è "un'utente", è il database stesso. Può leggere e scrivere qualunque riga di chiunque.
//
// Esiste per una sola ragione: il webhook di Stripe deve poter scrivere membership_status, che
// è l'unica cosa che nel nostro sito nessun ruolo del browser può toccare — per scelta, dal
// 13/12. Qualcuno deve pur poterla scrivere, e quel qualcuno è un messaggio firmato da Stripe.
//
// LE TRE REGOLE DI QUESTO FILE, scritte perché fra sei mesi sembrerà comodo violarle:
//   1. lo importa SOLO il webhook. Se un giorno lo importa anche una pagina, quella pagina
//      ha appena smesso di rispettare l'RLS e nessuno se ne accorgerà leggendo il codice;
//   2. non si usa mai per rispondere a una richiesta del browser. Mai;
//   3. niente cookie e niente sessione: non c'è nessuna utente da rappresentare, e
//      persistSession resta spento apposta perché non deve ricordarsi niente fra una
//      richiesta e l'altra.
export function creaClientServizio() {
  const { url } = configSupabaseObbligatoria()
  const chiave = chiaveServizioSupabase()
  if (!chiave) throw new Error('Manca SUPABASE_SECRET_KEY: senza, il webhook di Stripe non può scrivere la membership.')

  return createClient(url, chiave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
