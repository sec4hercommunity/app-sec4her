import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { configSupabaseObbligatoria } from './config'

// Client Supabase per il SERVER (Server Components, Server Actions, Route Handlers).
// La sessione dell'utente viaggia nei cookie: questo client li legge e, dove si può, li aggiorna.
// Usa la chiave pubblica: ogni lettura/scrittura passa dalle regole RLS del database come l'utente loggata.
export async function creaClientServer() {
  // Prima i cookie: così Next.js sa subito che la pagina dipende dalla richiesta e non la genera in anticipo
  // (una pagina riservata non deve mai esistere come HTML statico scaricabile).
  const archivioCookie = await cookies()
  const { url, chiave } = configSupabaseObbligatoria()

  return createServerClient(url, chiave, {
    cookies: {
      getAll() {
        return archivioCookie.getAll()
      },
      setAll(daImpostare) {
        try {
          daImpostare.forEach(({ name, value, options }) => archivioCookie.set(name, value, options))
        } catch {
          // Nei Server Components i cookie non si possono scrivere: ci pensa proxy.ts ad aggiornare la sessione.
        }
      },
    },
  })
}
