import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { configSupabaseObbligatoria } from './config'

// Usato da proxy.ts a ogni richiesta: rinnova la sessione Supabase (se il token sta per scadere) e scrive
// i cookie aggiornati sia sulla richiesta (per le pagine) sia sulla risposta (per il browser).
// Restituisce la risposta da usare e l'id dell'utente (null = non loggata).
export async function aggiornaSessione(richiesta: NextRequest) {
  const { url, chiave } = configSupabaseObbligatoria()
  let risposta = NextResponse.next({ request: richiesta })

  const supabase = createServerClient(url, chiave, {
    cookies: {
      getAll() {
        return richiesta.cookies.getAll()
      },
      setAll(daImpostare, intestazioni) {
        daImpostare.forEach(({ name, value }) => richiesta.cookies.set(name, value))
        risposta = NextResponse.next({ request: richiesta })
        daImpostare.forEach(({ name, value, options }) => risposta.cookies.set(name, value, options))
        // Intestazioni anti-cache suggerite da Supabase: una pagina con la sessione non va messa in cache condivisa.
        Object.entries(intestazioni ?? {}).forEach(([k, v]) => risposta.headers.set(k, v))
      },
    },
  })

  // getClaims() verifica la firma del token (non si fida del cookie così com'è).
  // Niente codice tra la creazione del client e questa chiamata: lo raccomanda Supabase.
  const { data } = await supabase.auth.getClaims()
  return { risposta, idUtente: (data?.claims?.sub as string | undefined) ?? null }
}

// Redirect che conserva i cookie della sessione appena rinnovata.
export function redirectConCookie(da: NextResponse, verso: URL): NextResponse {
  const r = NextResponse.redirect(verso)
  da.cookies.getAll().forEach((c) => r.cookies.set(c))
  return r
}
